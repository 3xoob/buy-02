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

class CartControllerTests {
    private final CartRepository carts = mock(CartRepository.class);
    private final ProductCatalog products = mock(ProductCatalog.class);
    private final CartController controller = new CartController(carts, products);

    @Test
    void addUsesTrustedProductDataFromCatalog() {
        ProductResponse product = new ProductResponse("product-1", "Trusted Mug", "Desc", "Kitchen", 12.5, 5, "seller-1", List.of("/img.png"), Instant.now(), Instant.now());
        when(products.get("product-1")).thenReturn(product);
        when(carts.findByUserId("client-1")).thenReturn(Optional.empty());
        when(carts.save(any(Cart.class))).thenAnswer(invocation -> invocation.getArgument(0));

        CartResponse response = controller.add("client-1", new CartItemRequest("product-1", 2));

        assertThat(response.items()).hasSize(1);
        CartItemResponse item = response.items().get(0);
        assertThat(item.productId()).isEqualTo("product-1");
        assertThat(item.sellerId()).isEqualTo("seller-1");
        assertThat(item.name()).isEqualTo("Trusted Mug");
        assertThat(item.price()).isEqualTo(12.5);
        assertThat(item.quantity()).isEqualTo(2);
        assertThat(item.subtotal()).isEqualTo(25.0);
    }

    @Test
    void addRejectsUnavailableQuantity() {
        ProductResponse product = new ProductResponse("product-1", "Trusted Mug", "Desc", "Kitchen", 12.5, 1, "seller-1", List.of(), Instant.now(), Instant.now());
        when(products.get("product-1")).thenReturn(product);
        when(carts.findByUserId("client-1")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> controller.add("client-1", new CartItemRequest("product-1", 2)))
            .isInstanceOf(ApiException.class)
            .extracting(ex -> ((ApiException) ex).getStatus())
            .isEqualTo(HttpStatus.CONFLICT);
    }
}
