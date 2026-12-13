package com.authapp.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Requête de création ou modification d'une publicité (Ad) par l'administrateur.
 */
public class SiteAdRequest {

    @NotBlank(message = "Le titre de la publicité est obligatoire")
    @Size(max = 120, message = "Le titre ne doit pas dépasser 120 caractères")
    private String title;

    @Size(max = 300, message = "Le texte ne doit pas dépasser 300 caractères")
    private String subtitle;

    @Size(max = 40, message = "Le badge ne doit pas dépasser 40 caractères")
    private String badgeText;

    @Size(max = 1000, message = "L'URL de l'image ne doit pas dépasser 1000 caractères")
    private String imageUrl;

    @Size(max = 500, message = "Le lien cible ne doit pas dépasser 500 caractères")
    private String targetUrl;

    @Size(max = 50, message = "Le texte du bouton ne doit pas dépasser 50 caractères")
    private String ctaLabel;

    private String displayStyle = "FLOATING";

    private boolean active = true;

    public SiteAdRequest() {
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getSubtitle() {
        return subtitle;
    }

    public void setSubtitle(String subtitle) {
        this.subtitle = subtitle;
    }

    public String getBadgeText() {
        return badgeText;
    }

    public void setBadgeText(String badgeText) {
        this.badgeText = badgeText;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public String getTargetUrl() {
        return targetUrl;
    }

    public void setTargetUrl(String targetUrl) {
        this.targetUrl = targetUrl;
    }

    public String getCtaLabel() {
        return ctaLabel;
    }

    public void setCtaLabel(String ctaLabel) {
        this.ctaLabel = ctaLabel;
    }

    public String getDisplayStyle() {
        return displayStyle;
    }

    public void setDisplayStyle(String displayStyle) {
        this.displayStyle = displayStyle;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
