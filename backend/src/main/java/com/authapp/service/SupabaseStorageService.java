package com.authapp.service;

import com.authapp.dto.ImageUploadResponse;
import com.authapp.exception.BusinessRuleException;
import com.fasterxml.jackson.databind.JsonNode;
import java.io.IOException;
import java.net.URI;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.util.UriUtils;

/**
 * Service de stockage cloud via Supabase Storage (bucket privé + URLs signées côté backend).
 * La clé secrète reste strictement côté serveur et seul le chemin canonique (supabase://...)
 * est stocké en base de données MySQL.
 */
@Service
public class SupabaseStorageService {

    public static final String STORAGE_SCHEME = "supabase://";
    private static final Logger log = LoggerFactory.getLogger(SupabaseStorageService.class);
    private static final Map<String, String> ALLOWED_CONTENT_TYPES = Map.of(
            "image/jpeg", ".jpg",
            "image/jpg", ".jpg",
            "image/png", ".png",
            "image/webp", ".webp"
    );

    private final RestTemplate restTemplate;
    private final String supabaseUrl;
    private final String serviceRoleKey;
    private final String bucket;
    private final String encodedBucket;
    private final int signedUrlTtlSeconds;
    private final Pattern signedUrlPattern;
    private final Map<String, CachedSignedUrl> signedUrlCache = new ConcurrentHashMap<>();

    public SupabaseStorageService(
            RestTemplate supabaseRestTemplate,
            @Value("${supabase.url:}") String supabaseUrl,
            @Value("${supabase.service-role-key:}") String serviceRoleKey,
            @Value("${supabase.storage.bucket:perfume-images}") String bucket,
            @Value("${supabase.storage.signed-url-ttl-seconds:3600}") int signedUrlTtlSeconds
    ) {
        this.restTemplate = supabaseRestTemplate;
        this.supabaseUrl = normalizeBaseUrl(supabaseUrl);
        this.serviceRoleKey = serviceRoleKey != null ? serviceRoleKey.trim() : "";
        this.bucket = bucket != null && !bucket.isBlank() ? bucket.trim() : "perfume-images";
        this.encodedBucket = UriUtils.encodePathSegment(this.bucket, StandardCharsets.UTF_8);
        this.signedUrlTtlSeconds = Math.max(60, signedUrlTtlSeconds);
        this.signedUrlPattern = Pattern.compile(
                "(?:/storage/v1)?/object/sign/(?:"
                        + Pattern.quote(this.bucket)
                        + "|"
                        + Pattern.quote(this.encodedBucket)
                        + ")/([^?#]+)"
        );
    }

    /**
     * Téléverse une image vers le bucket privé Supabase et retourne une URL signée temporaire
     * ainsi que le chemin de stockage canonique.
     */
    public ImageUploadResponse storePerfumeImage(MultipartFile file) {
        ensureConfigured();

        if (file == null || file.isEmpty()) {
            throw new BusinessRuleException("Veuillez sélectionner un fichier image valide.");
        }

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        String extension = ALLOWED_CONTENT_TYPES.get(contentType);
        if (extension == null) {
            throw new BusinessRuleException("Format d'image non pris en charge. Utilisez JPG, PNG ou WEBP.");
        }

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "parfum";
        String baseName = originalName.replaceFirst("\\.[^.]+$", "")
                .toLowerCase()
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-+|-+$", "");
        if (baseName.isBlank()) {
            baseName = "parfum";
        }
        if (baseName.length() > 36) {
            baseName = baseName.substring(0, 36);
        }

        String fileName = baseName + "-" + UUID.randomUUID().toString().substring(0, 8) + extension;
        String objectPath = "perfumes/" + fileName;

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new BusinessRuleException("Impossible de lire le fichier image envoyé.");
        }

        URI uploadUri = buildObjectUri("/storage/v1/object/", objectPath);
        HttpHeaders headers = buildAuthHeaders();
        headers.setContentType(MediaType.parseMediaType(contentType));
        headers.set("x-upsert", "true");

        try {
            restTemplate.exchange(
                    uploadUri,
                    HttpMethod.POST,
                    new HttpEntity<>(bytes, headers),
                    JsonNode.class
            );
        } catch (RestClientException ex) {
            log.error("Erreur lors du téléversement vers Supabase Storage ({}): {}", objectPath, ex.getMessage());
            throw new BusinessRuleException("Échec du téléversement de l'image vers Supabase Storage.");
        }

        String signedUrl = createSignedUrl(objectPath);
        return new ImageUploadResponse(signedUrl, STORAGE_SCHEME + objectPath, fileName);
    }

    /**
     * Convertit une URL signée Supabase (ou un chemin supabase://) en chemin de stockage canonique
     * afin de ne jamais persister de jeton expirant dans MySQL.
     */
    public String toStorageValue(String urlOrPath) {
        if (urlOrPath == null || urlOrPath.isBlank()) {
            return null;
        }
        String trimmed = urlOrPath.trim();
        if (trimmed.startsWith(STORAGE_SCHEME)) {
            String path = stripLeadingSlashes(trimmed.substring(STORAGE_SCHEME.length()));
            return path.isBlank() ? null : STORAGE_SCHEME + path;
        }

        Matcher matcher = signedUrlPattern.matcher(trimmed);
        if (matcher.find()) {
            String decodedPath = URLDecoder.decode(matcher.group(1), StandardCharsets.UTF_8);
            String extractedPath = stripLeadingSlashes(decodedPath);
            if (!extractedPath.isBlank()) {
                return STORAGE_SCHEME + extractedPath;
            }
        }
        return trimmed;
    }

    /**
     * Résout un chemin stocké en base vers une URL exploitable par le navigateur
     * (URL signée fraîche pour supabase://..., URL inchangée pour les autres URLs).
     */
    public String resolveAccessibleUrl(String storedValue) {
        if (storedValue == null || storedValue.isBlank()) {
            return "/assets/oud-imperial.jpg";
        }
        String trimmed = storedValue.trim();
        if (!trimmed.startsWith(STORAGE_SCHEME)) {
            return trimmed;
        }
        String objectPath = stripLeadingSlashes(trimmed.substring(STORAGE_SCHEME.length()));
        if (objectPath.isBlank()) {
            return "/assets/oud-imperial.jpg";
        }
        if (!isConfigured()) {
            log.warn("Supabase Storage non configuré ; impossible de signer {}", objectPath);
            return trimmed;
        }
        try {
            return getOrCreateSignedUrl(objectPath);
        } catch (RuntimeException ex) {
            log.warn("Impossible de générer l'URL signée Supabase pour {} : {}", objectPath, ex.getMessage());
            return trimmed;
        }
    }

    public List<String> resolveAccessibleUrls(List<String> storedValues) {
        if (storedValues == null || storedValues.isEmpty()) {
            return List.of();
        }
        Set<String> resolved = new LinkedHashSet<>();
        for (String value : storedValues) {
            if (value != null && !value.isBlank()) {
                resolved.add(resolveAccessibleUrl(value));
            }
        }
        return new ArrayList<>(resolved);
    }

    public void deleteStoredObjectQuietly(String storedValue) {
        if (storedValue == null || !storedValue.startsWith(STORAGE_SCHEME) || !isConfigured()) {
            return;
        }
        String objectPath = stripLeadingSlashes(storedValue.substring(STORAGE_SCHEME.length()));
        if (objectPath.isBlank()) {
            return;
        }
        signedUrlCache.remove(objectPath);
        URI deleteUri = buildObjectUri("/storage/v1/object/", objectPath);
        try {
            restTemplate.exchange(
                    deleteUri,
                    HttpMethod.DELETE,
                    new HttpEntity<>(buildAuthHeaders()),
                    Void.class
            );
        } catch (RestClientException ex) {
            log.warn("Suppression Supabase ignorée pour {} : {}", objectPath, ex.getMessage());
        }
    }

    private String getOrCreateSignedUrl(String objectPath) {
        CachedSignedUrl cached = signedUrlCache.get(objectPath);
        Instant now = Instant.now();
        if (cached != null && cached.expiresAt().isAfter(now.plusSeconds(30))) {
            return cached.url();
        }
        return createSignedUrl(objectPath);
    }

    private String createSignedUrl(String objectPath) {
        URI signUri = buildObjectUri("/storage/v1/object/sign/", objectPath);
        HttpHeaders headers = buildAuthHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        Map<String, Object> body = Map.of("expiresIn", signedUrlTtlSeconds);
        ResponseEntity<JsonNode> response;
        try {
            response = restTemplate.exchange(
                    signUri,
                    HttpMethod.POST,
                    new HttpEntity<>(body, headers),
                    JsonNode.class
            );
        } catch (RestClientException ex) {
            throw new BusinessRuleException("Impossible de signer l'URL Supabase Storage : " + ex.getMessage());
        }

        JsonNode json = response.getBody();
        String relativeSigned = json != null && json.hasNonNull("signedURL")
                ? json.get("signedURL").asText()
                : (json != null && json.hasNonNull("signedUrl") ? json.get("signedUrl").asText() : null);

        if (relativeSigned == null || relativeSigned.isBlank()) {
            throw new BusinessRuleException("Réponse invalide lors de la signature Supabase Storage.");
        }

        String fullUrl;
        if (relativeSigned.startsWith("http://") || relativeSigned.startsWith("https://")) {
            fullUrl = relativeSigned;
        } else if (relativeSigned.startsWith("/storage/v1/")) {
            fullUrl = supabaseUrl + relativeSigned;
        } else if (relativeSigned.startsWith("/")) {
            fullUrl = supabaseUrl + "/storage/v1" + relativeSigned;
        } else {
            fullUrl = supabaseUrl + "/storage/v1/" + relativeSigned;
        }

        signedUrlCache.put(objectPath, new CachedSignedUrl(fullUrl, Instant.now().plusSeconds(signedUrlTtlSeconds)));
        return fullUrl;
    }

    private URI buildObjectUri(String prefix, String objectPath) {
        String encodedPath = UriUtils.encodePath(stripLeadingSlashes(objectPath), StandardCharsets.UTF_8);
        return URI.create(supabaseUrl + prefix + encodedBucket + "/" + encodedPath);
    }

    private HttpHeaders buildAuthHeaders() {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(serviceRoleKey);
        headers.set("apikey", serviceRoleKey);
        return headers;
    }

    private boolean isConfigured() {
        return !supabaseUrl.isBlank() && !serviceRoleKey.isBlank();
    }

    private void ensureConfigured() {
        if (!isConfigured()) {
            throw new BusinessRuleException(
                    "Supabase Storage n'est pas configuré. Définissez SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY."
            );
        }
    }

    private static String normalizeBaseUrl(String rawUrl) {
        if (rawUrl == null) {
            return "";
        }
        return rawUrl.trim().replaceAll("/+$", "");
    }

    private static String stripLeadingSlashes(String value) {
        return value == null ? "" : value.replaceAll("^/+", "");
    }

    private record CachedSignedUrl(String url, Instant expiresAt) {
    }
}
