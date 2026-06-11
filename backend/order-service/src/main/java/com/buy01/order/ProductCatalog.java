package com.buy01.order;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

interface ProductCatalog {
    ProductResponse get(String productId);
}

@Component
class RestProductCatalog implements ProductCatalog {
    private final RestClient products;

    RestProductCatalog(@Value("${app.product-service-url}") String productServiceUrl) {
        this.products = RestClient.builder().baseUrl(productServiceUrl).build();
    }

    @Override
    public ProductResponse get(String productId) {
        try {
            ProductResponse product = products.get().uri("/products/{id}", productId).retrieve().body(ProductResponse.class);
            if (product == null) {
                throw new ApiException(HttpStatus.NOT_FOUND, "Product not found");
            }
            return product;
        } catch (ApiException ex) {
            throw ex;
        } catch (RestClientException ex) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Product not found");
        }
    }
}
