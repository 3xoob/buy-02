package com.buy01.order;

import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface OrderRepository extends MongoRepository<Order, String> {
    List<Order> findByUserIdOrderByCreatedAtDesc(String userId);
    List<Order> findBySellerIdsContainingOrderByCreatedAtDesc(String sellerId);
}
