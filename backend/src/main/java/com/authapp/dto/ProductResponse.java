package com.authapp.dto;

import com.authapp.model.Gender;
import com.authapp.model.Product;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.function.UnaryOperator;

/**
 * Représentation API d'un parfum avec galerie multi-images.
 */
public record ProductResponse(
        Long id,
        String name,
        String brand,
        String description,
        BigDecimal price,
        Integer volumeMl,
        Gender gender,
        String family,
        String topNotes,
        String heartNotes,
        String baseNotes,
        Integer stock,
        String imageUrl,
        List<String> imageUrls,
        boolean featured,
        boolean active,
        LocalDateTime createdAt
) {
    public static ProductResponse fromEntity(Product product) {
        return fromEntity(product, UnaryOperator.identity());
    }

    public static ProductResponse fromEntity(Product product, UnaryOperator<String> urlResolver) {
        Set<String> merged = new LinkedHashSet<>();
        if (product.getImageUrl() != null && !product.getImageUrl().isBlank()) {
            merged.add(urlResolver.apply(product.getImageUrl().trim()));
        }
        if (product.getImageUrls() != null) {
            for (String url : product.getImageUrls()) {
                if (url != null && !url.isBlank()) {
                    merged.add(urlResolver.apply(url.trim()));
                }
            }
        }
        List<String> gallery = new ArrayList<>(merged);
        String primary = gallery.isEmpty() ? "/assets/oud-imperial.jpg" : gallery.get(0);
        if (gallery.isEmpty()) {
            gallery.add(primary);
        }

        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getBrand(),
                product.getDescription(),
                product.getPrice(),
                product.getVolumeMl(),
                product.getGender(),
                product.getFamily(),
                product.getTopNotes(),
                product.getHeartNotes(),
                product.getBaseNotes(),
                product.getStock(),
                primary,
                gallery,
                product.isFeatured(),
                product.isActive(),
                product.getCreatedAt()
        );
    }
}
