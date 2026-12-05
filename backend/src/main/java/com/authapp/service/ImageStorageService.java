package com.authapp.service;

import com.authapp.dto.ImageUploadResponse;
import com.authapp.exception.BusinessRuleException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * Service de stockage local des images de parfums téléversées par l'administrateur dans le dossier assets.
 */
@Service
public class ImageStorageService {

    private static final Map<String, String> ALLOWED_CONTENT_TYPES = Map.of(
            "image/jpeg", ".jpg",
            "image/jpg", ".jpg",
            "image/png", ".png",
            "image/webp", ".webp"
    );

    public ImageUploadResponse storePerfumeImage(MultipartFile file) {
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

        String shortId = UUID.randomUUID().toString().substring(0, 8);
        String fileName = baseName + "-" + shortId + extension;

        Path assetsDir = resolveAssetsDirectory();
        try {
            Files.createDirectories(assetsDir);
            Path destination = assetsDir.resolve(fileName).normalize();
            if (!destination.startsWith(assetsDir.normalize())) {
                throw new BusinessRuleException("Chemin de destination invalide.");
            }
            try (InputStream in = file.getInputStream()) {
                Files.copy(in, destination, StandardCopyOption.REPLACE_EXISTING);
            }
            return new ImageUploadResponse("/assets/" + fileName, fileName);
        } catch (IOException ex) {
            throw new BusinessRuleException("Impossible d'enregistrer l'image dans le dossier assets.");
        }
    }

    private Path resolveAssetsDirectory() {
        Path parentFrontendPublic = Path.of("..", "frontend", "public").toAbsolutePath().normalize();
        if (Files.isDirectory(parentFrontendPublic)) {
            return parentFrontendPublic.resolve("assets");
        }
        Path localFrontendPublic = Path.of("frontend", "public").toAbsolutePath().normalize();
        if (Files.isDirectory(localFrontendPublic)) {
            return localFrontendPublic.resolve("assets");
        }
        return Path.of("uploads", "assets").toAbsolutePath().normalize();
    }
}
