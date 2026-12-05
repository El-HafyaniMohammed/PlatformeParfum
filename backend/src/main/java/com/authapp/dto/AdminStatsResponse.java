package com.authapp.dto;

import java.math.BigDecimal;

/**
 * Statistiques synthétiques du tableau de bord administrateur.
 */
public record AdminStatsResponse(
        long totalOrders,
        BigDecimal revenueDelivered,
        long pendingOrders,
        long outOfStockProducts
) {
}
