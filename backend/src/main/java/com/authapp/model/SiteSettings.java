package com.authapp.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDateTime;

/**
 * Paramètres visuels de la page d'accueil (bannière principale).
 */
@Entity
@Table(name = "site_settings")
public class SiteSettings {

    public static final Long DEFAULT_ID = 1L;

    @Id
    private Long id = DEFAULT_ID;

    @Column(name = "hero_image_url", nullable = false, length = 500)
    private String heroImageUrl;

    @Column(name = "hero_eyebrow", length = 120)
    private String heroEyebrow;

    @Column(name = "hero_title", length = 160)
    private String heroTitle;

    @Column(name = "hero_subtitle", length = 500)
    private String heroSubtitle;

    @Column(name = "hero_cta_label", length = 60)
    private String heroCtaLabel;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    public SiteSettings() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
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

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
