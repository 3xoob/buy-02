package com.buy01.order;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class OrderControllerTests {
    private final CartRepository carts = mock(CartRepository.class);
    private final OrderRepository orders = mock(OrderRepository.class);
    private final ProductCatalog products = mock(ProductCatalog.class);
    private final OrderController controller = new OrderController(carts, orders, products);

    @Test
    void checkoutRecalculatesItemsFromCurrentProductData() {
        Cart cart = cartWithItem("product-1", 2, 1.0, "Tampered Name", "attacker");
        ProductResponse product = new ProductResponse("product-1", "Trusted Mug", "Desc", "Kitchen", 12.5, 5, "seller-1", List.of("/img.png"), Instant.now(), Instant.now());
        when(carts.findByUserId("client-1")).thenReturn(Optional.of(cart));
        when(products.get("product-1")).thenReturn(product);
        when(orders.save(any(Order.class))).thenAnswer(invocation -> {
            Order order = invocation.getArgument(0);
            order.setId("order-1");
            return order;
        });

        OrderResponse response = controller.checkout("client-1", new CheckoutRequest("Road 1"));

        assertThat(response.total()).isEqualTo(25.0);
        assertThat(response.sellerIds()).containsExactly("seller-1");
        OrderItemResponse item = response.items().get(0);
        assertThat(item.name()).isEqualTo("Trusted Mug");
        assertThat(item.price()).isEqualTo(12.5);
        assertThat(item.subtotal()).isEqualTo(25.0);
    }

    @Test
    void checkoutRejectsUnavailableQuantity() {
        Cart cart = cartWithItem("product-1", 3, 12.5, "Trusted Mug", "seller-1");
        ProductResponse product = new ProductResponse("product-1", "Trusted Mug", "Desc", "Kitchen", 12.5, 2, "seller-1", List.of(), Instant.now(), Instant.now());
        when(carts.findByUserId("client-1")).thenReturn(Optional.of(cart));
        when(products.get("product-1")).thenReturn(product);

        assertThatThrownBy(() -> controller.checkout("client-1", new CheckoutRequest("Road 1")))
            .isInstanceOf(ApiException.class)
            .extracting(ex -> ((ApiException) ex).getStatus())
            .isEqualTo(HttpStatus.CONFLICT);
    }

    private Cart cartWithItem(String productId, int quantity, double price, String name, String sellerId) {
        CartItem item = new CartItem();
        item.setProductId(productId);
        item.setQuantity(quantity);
        item.setPrice(price);
        item.setName(name);
        item.setSellerId(sellerId);

        Cart cart = new Cart();
        cart.setId("cart-1");
        cart.setUserId("client-1");
        cart.setItems(List.of(item));
        return cart;
    }
}
