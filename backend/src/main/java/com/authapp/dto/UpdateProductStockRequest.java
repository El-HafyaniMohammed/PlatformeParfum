package com.authapp.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

/**
 * Requête de mise à jour rapide du stock d'un parfum.
 */
public record UpdateProductStockRequest(
        @NotNull(message = "Le stock est obligatoire")
        @Min(value = 0, message = "Le stock ne peut pas être négatif")
        Integer stock
) {
}
