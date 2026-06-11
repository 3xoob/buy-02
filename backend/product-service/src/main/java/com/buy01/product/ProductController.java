package com.buy01.product;

import jakarta.validation.Valid;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;
import org.springframework.http.HttpStatus;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/products")
public class ProductController {
    private static final String PRICE_FIELD = "price";
    private final ProductRepository products;
    private final MongoTemplate mongo;

    public ProductController(ProductRepository products, MongoTemplate mongo) {
        this.products = products;
        this.mongo = mongo;
    }

    @GetMapping
    ProductPageResponse list(@RequestHeader(value = "X-User-Id", required = false) String userId,
                             @RequestHeader(value = "X-User-Role", required = false) String role,
                             @RequestParam(value = "q", required = false) String q,
                             @RequestParam(value = "category", required = false) String category,
                             @RequestParam(value = "minPrice", required = false) Double minPrice,
                             @RequestParam(value = "maxPrice", required = false) Double maxPrice,
                             @RequestParam(value = "sort", defaultValue = "newest") String sort,
                             @RequestParam(value = "page", defaultValue = "0") int page,
                             @RequestParam(value = "size", defaultValue = "12") int size) {
        Query query = query(userId, role, q, category, minPrice, maxPrice);
        long total = mongo.count(query, Product.class);
        int safePage = Math.max(0, page);
        int safeSize = Math.max(1, Math.min(size, 50));
        query.with(PageRequest.of(safePage, safeSize, sort(sort)));
        List<ProductResponse> content = mongo.find(query, Product.class).stream().map(this::toResponse).toList();
        int totalPages = (int) Math.ceil((double) total / safeSize);
        return new ProductPageResponse(content, total, safePage, safeSize, totalPages);
    }

    @GetMapping("/{id}")
    ProductResponse get(@PathVariable("id") String id) {
        return toResponse(find(id));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ProductResponse create(@RequestHeader("X-User-Id") String userId, @RequestHeader("X-User-Role") String role, @Valid @RequestBody ProductRequest request) {
        requireSeller(role);
        Product product = new Product();
        apply(product, request);
        product.setUserId(userId);
        product.setCreatedAt(Instant.now());
        product.setUpdatedAt(Instant.now());
        return toResponse(products.save(product));
    }

    @PutMapping("/{id}")
    ProductResponse update(@PathVariable("id") String id, @RequestHeader("X-User-Id") String userId, @RequestHeader("X-User-Role") String role, @Valid @RequestBody ProductRequest request) {
        requireSeller(role);
        Product product = find(id);
        requireOwner(product, userId);
        apply(product, request);
        product.setUpdatedAt(Instant.now());
        return toResponse(products.save(product));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable("id") String id, @RequestHeader("X-User-Id") String userId, @RequestHeader("X-User-Role") String role) {
        requireSeller(role);
        Product product = find(id);
        requireOwner(product, userId);
        products.delete(product);
    }

    private Product find(String id) {
        return products.findById(id).orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Product not found"));
    }

    private void apply(Product product, ProductRequest request) {
        product.setName(request.name().trim());
        product.setDescription(request.description().trim());
        product.setCategory(request.category() == null || request.category().isBlank() ? "General" : request.category().trim());
        product.setPrice(request.price());
        product.setQuantity(request.quantity());
        product.setImageUrls(request.imageUrls());
    }

    private void requireSeller(String role) {
        if (!"SELLER".equals(role)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Seller role is required");
        }
    }

    private void requireOwner(Product product, String userId) {
        if (!product.getUserId().equals(userId)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "You can only modify your own products");
        }
    }

    private ProductResponse toResponse(Product product) {
        return new ProductResponse(product.getId(), product.getName(), product.getDescription(), product.getCategory(), product.getPrice(), product.getQuantity(), product.getUserId(), product.getImageUrls(), product.getCreatedAt(), product.getUpdatedAt());
    }

    private Query query(String userId, String role, String q, String category, Double minPrice, Double maxPrice) {
        List<Criteria> criteria = new ArrayList<>();
        if ("SELLER".equals(role) && userId != null) {
            criteria.add(Criteria.where("userId").is(userId));
        }
        if (q != null && !q.isBlank()) {
            String pattern = ".*" + Pattern.quote(q.trim()) + ".*";
            criteria.add(new Criteria().orOperator(Criteria.where("name").regex(pattern, "i"), Criteria.where("description").regex(pattern, "i")));
        }
        if (category != null && !category.isBlank()) {
            criteria.add(Criteria.where("category").regex("^" + Pattern.quote(category.trim()) + "$", "i"));
        }
        if (minPrice != null || maxPrice != null) {
            Criteria price = Criteria.where(PRICE_FIELD);
            if (minPrice != null) price = price.gte(minPrice);
            if (maxPrice != null) price = price.lte(maxPrice);
            criteria.add(price);
        }
        Query query = new Query();
        if (!criteria.isEmpty()) {
            query.addCriteria(new Criteria().andOperator(criteria.toArray(new Criteria[0])));
        }
        return query;
    }

    private Sort sort(String sort) {
        return switch (sort) {
            case "priceAsc" -> Sort.by(Sort.Direction.ASC, PRICE_FIELD);
            case "priceDesc" -> Sort.by(Sort.Direction.DESC, PRICE_FIELD);
            case "name" -> Sort.by(Sort.Direction.ASC, "name");
            default -> Sort.by(Sort.Direction.DESC, "createdAt");
        };
    }
}
