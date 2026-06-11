package com.buy01.order;

import jakarta.validation.Valid;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/cart")
public class CartController {
    private final CartRepository carts;
    private final ProductCatalog products;

    public CartController(CartRepository carts, ProductCatalog products) {
        this.carts = carts;
        this.products = products;
    }

    @GetMapping
    CartResponse get(@RequestHeader("X-User-Id") String userId) {
        return toResponse(cartFor(userId));
    }

    @PostMapping("/items")
    CartResponse add(@RequestHeader("X-User-Id") String userId, @Valid @RequestBody CartItemRequest request) {
        Cart cart = cartFor(userId);
        CartItem item = cart.getItems().stream().filter(existing -> existing.getProductId().equals(request.productId())).findFirst().orElse(null);
        if (item == null) {
            item = new CartItem();
            item.setProductId(request.productId());
            cart.getItems().add(item);
        }
        apply(item, products.get(request.productId()), item.getQuantity() == null ? request.quantity() : item.getQuantity() + request.quantity());
        cart.setUpdatedAt(Instant.now());
        return toResponse(carts.save(cart));
    }

    @PutMapping("/items/{productId}")
    CartResponse update(@RequestHeader("X-User-Id") String userId, @PathVariable("productId") String productId, @Valid @RequestBody CartItemRequest request) {
        if (!productId.equals(request.productId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Product id mismatch");
        }
        Cart cart = cartFor(userId);
        CartItem item = cart.getItems().stream().filter(existing -> existing.getProductId().equals(productId)).findFirst().orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Cart item not found"));
        apply(item, products.get(request.productId()), request.quantity());
        cart.setUpdatedAt(Instant.now());
        return toResponse(carts.save(cart));
    }

    @DeleteMapping("/items/{productId}")
    CartResponse remove(@RequestHeader("X-User-Id") String userId, @PathVariable("productId") String productId) {
        Cart cart = cartFor(userId);
        cart.getItems().removeIf(item -> item.getProductId().equals(productId));
        cart.setUpdatedAt(Instant.now());
        return toResponse(carts.save(cart));
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void clear(@RequestHeader("X-User-Id") String userId) {
        carts.findByUserId(userId).ifPresent(carts::delete);
    }

    private Cart cartFor(String userId) {
        return carts.findByUserId(userId).orElseGet(() -> {
            Cart cart = new Cart();
            cart.setUserId(userId);
            cart.setUpdatedAt(Instant.now());
            return cart;
        });
    }

    private void apply(CartItem item, ProductResponse product, Integer quantity) {
        if (product.price() == null || product.price() <= 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Product price is invalid");
        }
        if (product.quantity() == null || quantity > product.quantity()) {
            throw new ApiException(HttpStatus.CONFLICT, "Requested quantity is not available");
        }
        item.setProductId(product.id());
        item.setSellerId(product.userId());
        item.setName(product.name().trim());
        item.setPrice(product.price());
        item.setQuantity(quantity);
        item.setImageUrl(product.imageUrls() == null || product.imageUrls().isEmpty() ? null : product.imageUrls().get(0));
    }

    static CartResponse toResponse(Cart cart) {
        List<CartItemResponse> items = cart.getItems().stream().map(CartController::toResponse).toList();
        double total = items.stream().mapToDouble(CartItemResponse::subtotal).sum();
        return new CartResponse(cart.getId(), cart.getUserId(), items, total, cart.getUpdatedAt());
    }

    static CartItemResponse toResponse(CartItem item) {
        double subtotal = item.getPrice() * item.getQuantity();
        return new CartItemResponse(item.getProductId(), item.getSellerId(), item.getName(), item.getPrice(), item.getQuantity(), item.getImageUrl(), subtotal);
    }
}
