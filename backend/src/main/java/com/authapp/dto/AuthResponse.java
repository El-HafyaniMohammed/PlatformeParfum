package com.authapp.dto;

/**
 * Réponse retournée après une connexion réussie.
 */
public record AuthResponse(
        String token,
        String tokenType,
        UserResponse user
) {
}
