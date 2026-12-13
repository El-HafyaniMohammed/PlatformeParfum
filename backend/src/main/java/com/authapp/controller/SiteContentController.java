package com.authapp.controller;

import com.authapp.dto.SiteAdResponse;
import com.authapp.dto.SiteSettingsResponse;
import com.authapp.service.SiteContentService;
import java.util.List;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Endpoints publics pour la bannière de la page d'accueil et les publicités actives.
 */
@RestController
@RequestMapping("/api/site")
public class SiteContentController {

    private final SiteContentService siteContentService;

    public SiteContentController(SiteContentService siteContentService) {
        this.siteContentService = siteContentService;
    }

    @GetMapping("/settings")
    public ResponseEntity<SiteSettingsResponse> getPublicSiteSettings() {
        return ResponseEntity.ok(siteContentService.getSiteSettings());
    }

    @GetMapping("/ads")
    public ResponseEntity<List<SiteAdResponse>> getPublicActiveAds() {
        return ResponseEntity.ok(siteContentService.getPublicActiveAds());
    }
}
