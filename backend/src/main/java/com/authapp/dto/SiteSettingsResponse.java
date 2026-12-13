package com.authapp.dto;

import java.time.LocalDateTime;

/**
 * Configuration publique de la bannière d'accueil (avec URL image résolue).
 */
public record SiteSettingsResponse(
        String heroImageUrl,
        String heroEyebrow,
        String heroTitle,
        String heroSubtitle,
        String heroCtaLabel,
        LocalDateTime updatedAt
) {
}
