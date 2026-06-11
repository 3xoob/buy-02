package com.buy01.order;

import jakarta.validation.Valid;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/orders")
public class OrderController {
    private final CartRepository carts;
    private final OrderRepository orders;
    private final ProductCatalog products;

    public OrderController(CartRepository carts, OrderRepository orders, ProductCatalog products) {
        this.carts = carts;
        this.orders = orders;
        this.products = products;
    }

    @PostMapping("/checkout")
    @ResponseStatus(HttpStatus.CREATED)
    OrderResponse checkout(@RequestHeader("X-User-Id") String userId, @Valid @RequestBody CheckoutRequest request) {
        Cart cart = carts.findByUserId(userId).orElseThrow(() -> new ApiException(HttpStatus.BAD_REQUEST, "Cart is empty"));
        if (cart.getItems().isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Cart is empty");
        }
        Instant now = Instant.now();
        Order order = new Order();
        order.setUserId(userId);
        order.setAddress(request.address().trim());
        order.setStatus(OrderStatus.PENDING);
        order.setPaymentMethod(PaymentMethod.PAY_ON_DELIVERY);
        order.setCreatedAt(now);
        order.setUpdatedAt(now);
        List<OrderItem> items = cart.getItems().stream().map(this::toValidatedOrderItem).toList();
        order.setItems(items);
        order.setSellerIds(items.stream().map(OrderItem::getSellerId).distinct().toList());
        order.setTotal(items.stream().mapToDouble(OrderItem::getSubtotal).sum());
        Order saved = orders.save(order);
        carts.delete(cart);
        return toResponse(saved);
    }

    @GetMapping
    List<OrderResponse> list(@RequestHeader("X-User-Id") String userId,
                             @RequestParam(value = "status", required = false) OrderStatus status,
                             @RequestParam(value = "q", required = false) String q,
                             @RequestParam(value = "date", required = false) String date) {
        return filter(orders.findByUserIdOrderByCreatedAtDesc(userId), status, q, date).stream().map(this::toResponse).toList();
    }

    @GetMapping("/seller")
    List<OrderResponse> sellerOrders(@RequestHeader("X-User-Id") String sellerId,
                                     @RequestHeader("X-User-Role") String role,
                                     @RequestParam(value = "status", required = false) OrderStatus status,
                                     @RequestParam(value = "q", required = false) String q,
                                     @RequestParam(value = "date", required = false) String date) {
        requireSeller(role);
        return filter(orders.findBySellerIdsContainingOrderByCreatedAtDesc(sellerId), status, q, date).stream().map(this::toResponse).toList();
    }

    @GetMapping("/{id}")
    OrderResponse get(@RequestHeader("X-User-Id") String userId, @RequestHeader("X-User-Role") String role, @PathVariable("id") String id) {
        Order order = find(id);
        requireParticipant(order, userId, role);
        return toResponse(order);
    }

    @PostMapping("/{id}/cancel")
    OrderResponse cancel(@RequestHeader("X-User-Id") String userId, @PathVariable("id") String id) {
        Order order = find(id);
        if (!order.getUserId().equals(userId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only cancel your own orders");
        }
        if (order.getStatus() == OrderStatus.SHIPPED || order.getStatus() == OrderStatus.DELIVERED || order.getStatus() == OrderStatus.CANCELLED) {
            throw new ApiException(HttpStatus.CONFLICT, "Order can no longer be cancelled");
        }
        order.setStatus(OrderStatus.CANCELLED);
        order.setUpdatedAt(Instant.now());
        return toResponse(orders.save(order));
    }

    @PostMapping("/{id}/redo")
    CartResponse redo(@RequestHeader("X-User-Id") String userId, @PathVariable("id") String id) {
        Order order = find(id);
        if (!order.getUserId().equals(userId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only redo your own orders");
        }
        Cart cart = carts.findByUserId(userId).orElseGet(() -> {
            Cart created = new Cart();
            created.setUserId(userId);
            return created;
        });
        cart.setItems(order.getItems().stream().map(this::toCartItem).toList());
        cart.setUpdatedAt(Instant.now());
        return CartController.toResponse(carts.save(cart));
    }

    @GetMapping("/analytics/me")
    UserAnalyticsResponse userAnalytics(@RequestHeader("X-User-Id") String userId) {
        List<Order> active = orders.findByUserIdOrderByCreatedAtDesc(userId).stream().filter(order -> order.getStatus() != OrderStatus.CANCELLED).toList();
        return new UserAnalyticsResponse(active.stream().mapToDouble(Order::getTotal).sum(), active.size(), metrics(active.stream().flatMap(order -> order.getItems().stream()).toList()));
    }

    @GetMapping("/analytics/seller")
    SellerAnalyticsResponse sellerAnalytics(@RequestHeader("X-User-Id") String sellerId, @RequestHeader("X-User-Role") String role) {
        requireSeller(role);
        List<Order> active = orders.findBySellerIdsContainingOrderByCreatedAtDesc(sellerId).stream().filter(order -> order.getStatus() != OrderStatus.CANCELLED).toList();
        List<OrderItem> sellerItems = active.stream().flatMap(order -> order.getItems().stream()).filter(item -> sellerId.equals(item.getSellerId())).toList();
        return new SellerAnalyticsResponse(sellerItems.stream().mapToDouble(OrderItem::getSubtotal).sum(), sellerItems.stream().mapToInt(OrderItem::getQuantity).sum(), active.size(), metrics(sellerItems));
    }

    private List<Order> filter(List<Order> source, OrderStatus status, String q, String date) {
        String needle = q == null ? "" : q.trim().toLowerCase();
        LocalDate targetDate = date == null || date.isBlank() ? null : LocalDate.parse(date);
        return source.stream()
            .filter(order -> status == null || order.getStatus() == status)
            .filter(order -> needle.isEmpty() || order.getId().toLowerCase().contains(needle) || order.getItems().stream().anyMatch(item -> item.getName().toLowerCase().contains(needle)))
            .filter(order -> targetDate == null || LocalDate.ofInstant(order.getCreatedAt(), ZoneOffset.UTC).equals(targetDate))
            .toList();
    }

    private List<ProductMetric> metrics(List<OrderItem> items) {
        Map<String, ProductMetricAccumulator> totals = new HashMap<>();
        for (OrderItem item : items) {
            ProductMetricAccumulator metric = totals.computeIfAbsent(item.getProductId(), ignored -> new ProductMetricAccumulator(item.getProductId(), item.getName()));
            metric.units += item.getQuantity();
            metric.total += item.getSubtotal();
        }
        return totals.values().stream()
            .sorted(Comparator.comparingInt(ProductMetricAccumulator::units).reversed())
            .limit(5)
            .map(metric -> new ProductMetric(metric.productId, metric.name, metric.units, metric.total))
            .toList();
    }

    private Order find(String id) {
        return orders.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Order not found"));
    }

    private void requireSeller(String role) {
        if (!"SELLER".equals(role)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Seller role is required");
        }
    }

    private void requireParticipant(Order order, String userId, String role) {
        if (order.getUserId().equals(userId) || ("SELLER".equals(role) && order.getSellerIds().contains(userId))) {
            return;
        }
        throw new ApiException(HttpStatus.FORBIDDEN, "You cannot access this order");
    }

    private OrderItem toValidatedOrderItem(CartItem item) {
        ProductResponse product = products.get(item.getProductId());
        if (product.quantity() == null || item.getQuantity() > product.quantity()) {
            throw new ApiException(HttpStatus.CONFLICT, "Requested quantity is not available for " + product.name());
        }
        OrderItem orderItem = new OrderItem();
        orderItem.setProductId(product.id());
        orderItem.setSellerId(product.userId());
        orderItem.setName(product.name());
        orderItem.setPrice(product.price());
        orderItem.setQuantity(item.getQuantity());
        orderItem.setImageUrl(product.imageUrls() == null || product.imageUrls().isEmpty() ? null : product.imageUrls().get(0));
        orderItem.setSubtotal(product.price() * item.getQuantity());
        return orderItem;
    }

    private CartItem toCartItem(OrderItem item) {
        CartItem cartItem = new CartItem();
        cartItem.setProductId(item.getProductId());
        cartItem.setSellerId(item.getSellerId());
        cartItem.setName(item.getName());
        cartItem.setPrice(item.getPrice());
        cartItem.setQuantity(item.getQuantity());
        cartItem.setImageUrl(item.getImageUrl());
        return cartItem;
    }

    private OrderResponse toResponse(Order order) {
        return new OrderResponse(order.getId(), order.getUserId(), order.getSellerIds(), order.getItems().stream().map(this::toResponse).toList(), order.getAddress(), order.getStatus(), order.getPaymentMethod(), order.getTotal(), order.getCreatedAt(), order.getUpdatedAt());
    }

    private OrderItemResponse toResponse(OrderItem item) {
        return new OrderItemResponse(item.getProductId(), item.getSellerId(), item.getName(), item.getPrice(), item.getQuantity(), item.getImageUrl(), item.getSubtotal());
    }

    private static class ProductMetricAccumulator {
        private final String productId;
        private final String name;
        private int units;
        private double total;

        ProductMetricAccumulator(String productId, String name) {
            this.productId = productId;
            this.name = name;
        }

        int units() { return units; }
    }
}
