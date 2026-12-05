package com.authapp.dto;

import com.authapp.model.OrderItem;
import java.math.BigDecimal;

/**
 * Représentation d'un article dans une commande.
 */
public record OrderItemResponse(
        Long id,
        Long productId,
        String productName,
        BigDecimal unitPrice,
        Integer quantity,
        BigDecimal lineTotal
) {
    public static OrderItemResponse fromEntity(OrderItem item) {
        BigDecimal lineTotal = item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
        return new OrderItemResponse(
                item.getId(),
                item.getProduct() != null ? item.getProduct().getId() : null,
                item.getProductName(),
                item.getUnitPrice(),
                item.getQuantity(),
                lineTotal
        );
    }
}
