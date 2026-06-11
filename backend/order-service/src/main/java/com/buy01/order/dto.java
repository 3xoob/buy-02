package com.buy01.order;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.List;

record CartItemRequest(@NotBlank String productId, @NotNull @Min(1) Integer quantity) {}
record CartItemResponse(String productId, String sellerId, String name, Double price, Integer quantity, String imageUrl, Double subtotal) {}
record CartResponse(String id, String userId, List<CartItemResponse> items, Double total, Instant updatedAt) {}
record CheckoutRequest(@NotBlank String address) {}
record OrderItemResponse(String productId, String sellerId, String name, Double price, Integer quantity, String imageUrl, Double subtotal) {}
record OrderResponse(String id, String userId, List<String> sellerIds, List<OrderItemResponse> items, String address, OrderStatus status, PaymentMethod paymentMethod, Double total, Instant createdAt, Instant updatedAt) {}
record ProductMetric(String productId, String name, Integer units, Double total) {}
record UserAnalyticsResponse(Double totalSpent, Integer orderCount, List<ProductMetric> mostBoughtProducts) {}
record SellerAnalyticsResponse(Double revenue, Integer unitsSold, Integer orderCount, List<ProductMetric> bestSellingProducts) {}
record ProductResponse(String id, String name, String description, String category, Double price, Integer quantity, String userId, List<String> imageUrls, Instant createdAt, Instant updatedAt) {}
