package com.authapp.service;

import com.authapp.dto.SiteAdRequest;
import com.authapp.dto.SiteAdResponse;
import com.authapp.dto.SiteSettingsRequest;
import com.authapp.dto.SiteSettingsResponse;
import com.authapp.exception.ResourceNotFoundException;
import com.authapp.model.SiteAd;
import com.authapp.model.SiteSettings;
import com.authapp.repository.SiteAdRepository;
import com.authapp.repository.SiteSettingsRepository;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Service gérant la bannière de la page d'accueil et les publicités (Ads).
 */
@Service
public class SiteContentService {

    private static final String DEFAULT_HERO_IMAGE = "/assets/cuir-sahara.jpg";
    private static final String DEFAULT_HERO_EYEBROW = "Nouvelle Collection";
    private static final String DEFAULT_HERO_TITLE = "Sillage d'Orient";
    private static final String DEFAULT_HERO_SUBTITLE =
            "Extraits de parfum rares, bois précieux & décants sur mesure.\nPaiement à la livraison au Maroc · Offerte dès 500 MAD.";
    private static final String DEFAULT_HERO_CTA = "DÉCOUVRIR";

    private final SiteSettingsRepository siteSettingsRepository;
    private final SiteAdRepository siteAdRepository;
    private final SupabaseStorageService supabaseStorageService;

    public SiteContentService(
            SiteSettingsRepository siteSettingsRepository,
            SiteAdRepository siteAdRepository,
            SupabaseStorageService supabaseStorageService
    ) {
        this.siteSettingsRepository = siteSettingsRepository;
        this.siteAdRepository = siteAdRepository;
        this.supabaseStorageService = supabaseStorageService;
    }

    @Transactional(readOnly = true)
    public SiteSettingsResponse getSiteSettings() {
        return siteSettingsRepository.findById(SiteSettings.DEFAULT_ID)
                .map(this::toSettingsResponse)
                .orElseGet(() -> new SiteSettingsResponse(
                        DEFAULT_HERO_IMAGE,
                        DEFAULT_HERO_EYEBROW,
                        DEFAULT_HERO_TITLE,
                        DEFAULT_HERO_SUBTITLE,
                        DEFAULT_HERO_CTA,
                        null
                ));
    }

    @Transactional
    public SiteSettingsResponse updateSiteSettings(SiteSettingsRequest request) {
        SiteSettings settings = siteSettingsRepository.findById(SiteSettings.DEFAULT_ID)
                .orElseGet(SiteSettings::new);
        settings.setId(SiteSettings.DEFAULT_ID);

        String storedHeroUrl = supabaseStorageService.toStorageValue(request.getHeroImageUrl());
        settings.setHeroImageUrl(
                storedHeroUrl != null && !storedHeroUrl.isBlank() ? storedHeroUrl : DEFAULT_HERO_IMAGE
        );
        settings.setHeroEyebrow(trimOrDefault(request.getHeroEyebrow(), DEFAULT_HERO_EYEBROW));
        settings.setHeroTitle(trimOrDefault(request.getHeroTitle(), DEFAULT_HERO_TITLE));
        settings.setHeroSubtitle(trimOrDefault(request.getHeroSubtitle(), DEFAULT_HERO_SUBTITLE));
        settings.setHeroCtaLabel(trimOrDefault(request.getHeroCtaLabel(), DEFAULT_HERO_CTA));
        settings.setUpdatedAt(LocalDateTime.now());

        SiteSettings saved = siteSettingsRepository.save(settings);
        return toSettingsResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<SiteAdResponse> getPublicActiveAds() {
        return siteAdRepository.findByActiveTrueOrderByCreatedAtDesc()
                .stream()
                .map(this::toAdResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SiteAdResponse> getAllAdsForAdmin() {
        return siteAdRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toAdResponse)
                .toList();
    }

    @Transactional
    public SiteAdResponse createAd(SiteAdRequest request) {
        SiteAd ad = new SiteAd();
        applyAdRequest(ad, request);
        return toAdResponse(siteAdRepository.save(ad));
    }

    @Transactional
    public SiteAdResponse updateAd(Long id, SiteAdRequest request) {
        SiteAd ad = siteAdRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Publicité introuvable."));
        applyAdRequest(ad, request);
        return toAdResponse(siteAdRepository.save(ad));
    }

    @Transactional
    public SiteAdResponse toggleAd(Long id) {
        SiteAd ad = siteAdRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Publicité introuvable."));
        ad.setActive(!ad.isActive());
        return toAdResponse(siteAdRepository.save(ad));
    }

    @Transactional
    public void deleteAd(Long id) {
        SiteAd ad = siteAdRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Publicité introuvable."));
        String oldImage = ad.getImageUrl();
        siteAdRepository.delete(ad);
        if (oldImage != null && !oldImage.isBlank()) {
            supabaseStorageService.deleteStoredObjectQuietly(oldImage);
        }
    }

    private void applyAdRequest(SiteAd ad, SiteAdRequest request) {
        ad.setTitle(request.getTitle().trim());
        ad.setSubtitle(trimOrEmpty(request.getSubtitle()));
        ad.setBadgeText(trimOrEmpty(request.getBadgeText()));
        String storedImage = supabaseStorageService.toStorageValue(request.getImageUrl());
        ad.setImageUrl(storedImage != null ? storedImage : "");
        ad.setTargetUrl(trimOrEmpty(request.getTargetUrl()));
        ad.setCtaLabel(trimOrEmpty(request.getCtaLabel()));
        String style = request.getDisplayStyle() != null
                ? request.getDisplayStyle().trim().toUpperCase()
                : "FLOATING";
        ad.setDisplayStyle("BANNER".equals(style) ? "BANNER" : "FLOATING");
        ad.setActive(request.isActive());
    }

    private SiteSettingsResponse toSettingsResponse(SiteSettings settings) {
        String resolvedHero = supabaseStorageService.resolveAccessibleUrl(settings.getHeroImageUrl());
        return new SiteSettingsResponse(
                resolvedHero,
                settings.getHeroEyebrow(),
                settings.getHeroTitle(),
                settings.getHeroSubtitle(),
                settings.getHeroCtaLabel(),
                settings.getUpdatedAt()
        );
    }

    private SiteAdResponse toAdResponse(SiteAd ad) {
        String resolvedImage = ad.getImageUrl() != null && !ad.getImageUrl().isBlank()
                ? supabaseStorageService.resolveAccessibleUrl(ad.getImageUrl())
                : "";
        return new SiteAdResponse(
                ad.getId(),
                ad.getTitle(),
                ad.getSubtitle(),
                ad.getBadgeText(),
                resolvedImage,
                ad.getTargetUrl(),
                ad.getCtaLabel(),
                ad.getDisplayStyle(),
                ad.isActive(),
                ad.getCreatedAt()
        );
    }

    private String trimOrEmpty(String value) {
        return value == null ? "" : value.trim();
    }

    private String trimOrDefault(String value, String fallback) {
        if (value == null || value.isBlank()) {
            return fallback;
        }
        return value.trim();
    }
}
