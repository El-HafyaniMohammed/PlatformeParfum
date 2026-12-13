package com.authapp.dto;

import jakarta.validation.constraints.Size;

/**
 * Mise à jour de la bannière de la page d'accueil depuis l'administration.
 */
public class SiteSettingsRequest {

    @Size(max = 1000, message = "L'URL de l'image ne doit pas dépasser 1000 caractères")
    private String heroImageUrl;

    @Size(max = 120, message = "Le sur-titre ne doit pas dépasser 120 caractères")
    private String heroEyebrow;

    @Size(max = 160, message = "Le titre ne doit pas dépasser 160 caractères")
    private String heroTitle;

    @Size(max = 500, message = "Le sous-titre ne doit pas dépasser 500 caractères")
    private String heroSubtitle;

    @Size(max = 60, message = "Le libellé du bouton ne doit pas dépasser 60 caractères")
    private String heroCtaLabel;

    public SiteSettingsRequest() {
    }

    public String getHeroImageUrl() {
        return heroImageUrl;
    }

    public void setHeroImageUrl(String heroImageUrl) {
        this.heroImageUrl = heroImageUrl;
    }

    public String getHeroEyebrow() {
        return heroEyebrow;
    }

    public void setHeroEyebrow(String heroEyebrow) {
        this.heroEyebrow = heroEyebrow;
    }

    public String getHeroTitle() {
        return heroTitle;
    }

    public void setHeroTitle(String heroTitle) {
        this.heroTitle = heroTitle;
    }

    public String getHeroSubtitle() {
        return heroSubtitle;
    }

    public void setHeroSubtitle(String heroSubtitle) {
        this.heroSubtitle = heroSubtitle;
    }

    public String getHeroCtaLabel() {
        return heroCtaLabel;
    }

    public void setHeroCtaLabel(String heroCtaLabel) {
        this.heroCtaLabel = heroCtaLabel;
    }
}
