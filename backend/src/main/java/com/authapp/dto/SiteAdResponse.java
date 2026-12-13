package com.authapp.dto;

import java.time.LocalDateTime;

/**
 * Représentation API d'une publicité (avec URL image résolue).
 */
public record SiteAdResponse(
        Long id,
        String title,
        String subtitle,
        String badgeText,
        String imageUrl,
        String targetUrl,
        String ctaLabel,
        String displayStyle,
        boolean active,
        LocalDateTime createdAt
) {
}
