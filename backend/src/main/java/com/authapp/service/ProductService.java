package com.authapp.service;

import com.authapp.dto.PagedResponse;
import com.authapp.dto.ProductRequest;
import com.authapp.dto.ProductResponse;
import com.authapp.exception.BusinessRuleException;
import com.authapp.exception.ResourceNotFoundException;
import com.authapp.model.Gender;
import com.authapp.model.Product;
import com.authapp.repository.OrderRepository;
import com.authapp.repository.ProductRepository;
import jakarta.persistence.criteria.Predicate;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service métier pour la consultation du catalogue public et la gestion admin des parfums.
 */
@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final OrderRepository orderRepository;
    private final SupabaseStorageService supabaseStorageService;

    public ProductService(
            ProductRepository productRepository,
            OrderRepository orderRepository,
            SupabaseStorageService supabaseStorageService
    ) {
        this.productRepository = productRepository;
        this.orderRepository = orderRepository;
        this.supabaseStorageService = supabaseStorageService;
    }

    @Transactional(readOnly = true)
    public PagedResponse<ProductResponse> getPublicCatalog(
            String search,
            Gender gender,
            String family,
            Boolean featured,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            int page,
            int size,
            String sortBy
    ) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 48);
        Sort sort = resolveSort(sortBy);
        Pageable pageable = PageRequest.of(safePage, safeSize, sort);

        Specification<Product> spec = buildPublicSpecification(
                search, gender, family, featured, minPrice, maxPrice
        );

        Page<ProductResponse> productPage = productRepository.findAll(spec, pageable)
                .map(this::toResponse);

        return PagedResponse.fromPage(productPage);
    }

    @Transactional(readOnly = true)
    public ProductResponse getPublicProductById(Long id) {
        Product product = productRepository.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Parfum introuvable."));
        return toResponse(product);
    }

    @Transactional(readOnly = true)
    public List<String> getAvailableFamilies() {
        return productRepository.findDistinctActiveFamilies();
    }

    @Transactional(readOnly = true)
    public List<ProductResponse> getAllProductsForAdmin() {
        return productRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public ProductResponse createProduct(ProductRequest request) {
        Product product = new Product();
        applyRequest(product, request);
        Product saved = productRepository.save(product);
        return toResponse(saved);
    }

    @Transactional
    public ProductResponse updateProduct(Long id, ProductRequest request) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Parfum introuvable."));
        applyRequest(product, request);
        Product saved = productRepository.save(product);
        return toResponse(saved);
    }

    @Transactional
    public ProductResponse deactivateProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Parfum introuvable."));
        product.setActive(false);
        Product saved = productRepository.save(product);
        return toResponse(saved);
    }

    @Transactional
    public ProductResponse activateProduct(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Parfum introuvable."));
        product.setActive(true);
        Product saved = productRepository.save(product);
        return toResponse(saved);
    }

    @Transactional
    public ProductResponse updateProductStock(Long id, Integer stock) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Parfum introuvable."));
        product.setStock(Math.max(0, stock));
        Product saved = productRepository.save(product);
        return toResponse(saved);
    }

    @Transactional
    public ProductResponse toggleFeatured(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Parfum introuvable."));
        product.setFeatured(!product.isFeatured());
        Product saved = productRepository.save(product);
        return toResponse(saved);
    }

    @Transactional
    public void deleteProductPermanently(Long id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Parfum introuvable."));
        if (orderRepository.existsOrderItemForProduct(id)) {
            throw new BusinessRuleException(
                    "Ce parfum figure dans des commandes existantes. Désactivez-le plutôt que de le supprimer."
            );
        }
        List<String> storedGallery = new ArrayList<>(product.getImageUrls());
        if (product.getImageUrl() != null) {
            storedGallery.add(product.getImageUrl());
        }
        productRepository.delete(product);
        storedGallery.stream().distinct().forEach(supabaseStorageService::deleteStoredObjectQuietly);
    }

    private ProductResponse toResponse(Product product) {
        return ProductResponse.fromEntity(product, supabaseStorageService::resolveAccessibleUrl);
    }

    private void applyRequest(Product product, ProductRequest request) {
        product.setName(trimOrEmpty(request.getName()));
        product.setBrand(trimOrEmpty(request.getBrand()));
        product.setDescription(trimOrEmpty(request.getDescription()));
        product.setPrice(request.getPrice());
        product.setVolumeMl(request.getVolumeMl());
        product.setGender(request.getGender());
        product.setFamily(trimOrEmpty(request.getFamily()));
        product.setTopNotes(trimOrEmpty(request.getTopNotes()));
        product.setHeartNotes(trimOrEmpty(request.getHeartNotes()));
        product.setBaseNotes(trimOrEmpty(request.getBaseNotes()));
        product.setStock(request.getStock());

        List<String> gallery = resolveGalleryImages(request.getImageUrl(), request.getImageUrls());
        product.setImageUrl(gallery.get(0));
        product.setImageUrls(gallery);
        product.setFeatured(request.isFeatured());
        product.setActive(request.isActive());
    }

    private String trimOrEmpty(String value) {
        return value == null ? "" : value.trim();
    }

    private List<String> resolveGalleryImages(String primaryUrl, List<String> extraUrls) {
        Set<String> ordered = new LinkedHashSet<>();
        if (extraUrls != null) {
            for (String url : extraUrls) {
                String normalized = supabaseStorageService.toStorageValue(url);
                if (normalized != null && !normalized.isBlank()) {
                    ordered.add(normalized);
                }
            }
        }
        String normalizedPrimary = supabaseStorageService.toStorageValue(primaryUrl);
        if (normalizedPrimary != null && !normalizedPrimary.isBlank()) {
            ordered.add(normalizedPrimary);
        }
        if (ordered.isEmpty()) {
            ordered.add("/assets/oud-imperial.jpg");
        }
        return new ArrayList<>(ordered);
    }

    private Specification<Product> buildPublicSpecification(
            String search,
            Gender gender,
            String family,
            Boolean featured,
            BigDecimal minPrice,
            BigDecimal maxPrice
    ) {
        return (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(cb.isTrue(root.get("active")));

            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("name")), pattern),
                        cb.like(cb.lower(root.get("brand")), pattern),
                        cb.like(cb.lower(root.get("family")), pattern),
                        cb.like(cb.lower(root.get("topNotes")), pattern),
                        cb.like(cb.lower(root.get("heartNotes")), pattern),
                        cb.like(cb.lower(root.get("baseNotes")), pattern)
                ));
            }

            if (gender != null) {
                predicates.add(cb.equal(root.get("gender"), gender));
            }

            if (family != null && !family.isBlank()) {
                predicates.add(cb.equal(cb.lower(root.get("family")), family.trim().toLowerCase()));
            }

            if (featured != null) {
                predicates.add(cb.equal(root.get("featured"), featured));
            }

            if (minPrice != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("price"), minPrice));
            }

            if (maxPrice != null) {
                predicates.add(cb.lessThanOrEqualTo(root.get("price"), maxPrice));
            }

            return cb.and(predicates.toArray(Predicate[]::new));
        };
    }

    private Sort resolveSort(String sortBy) {
        if (sortBy == null || sortBy.isBlank()) {
            return Sort.by(Sort.Order.desc("featured"), Sort.Order.desc("createdAt"));
        }
        return switch (sortBy) {
            case "price_asc" -> Sort.by(Sort.Order.asc("price"), Sort.Order.desc("id"));
            case "price_desc" -> Sort.by(Sort.Order.desc("price"), Sort.Order.desc("id"));
            case "name_asc" -> Sort.by(Sort.Order.asc("name"));
            case "newest" -> Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id"));
            default -> Sort.by(Sort.Order.desc("featured"), Sort.Order.desc("createdAt"));
        };
    }
}
