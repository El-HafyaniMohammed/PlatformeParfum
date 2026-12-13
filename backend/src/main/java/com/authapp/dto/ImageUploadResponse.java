package com.authapp.dto;

/**
 * Réponse suite au téléversement d'une image parfum vers Supabase Storage (bucket privé).
 */
public record ImageUploadResponse(
        String imageUrl,
        String storagePath,
        String fileName
) {
}
