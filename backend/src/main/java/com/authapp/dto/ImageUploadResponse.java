package com.authapp.dto;

/**
 * Réponse suite au téléversement d'une image parfum dans le dossier assets.
 */
public record ImageUploadResponse(
        String imageUrl,
        String fileName
) {
}
