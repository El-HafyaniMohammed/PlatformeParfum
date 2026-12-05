package com.authapp.dto;

import com.authapp.model.Order;
import com.authapp.model.OrderStatus;
import com.authapp.model.PaymentStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * Représentation complète d'une commande retournée par l'API.
 */
public record OrderResponse(
        Long id,
        Long userId,
        String userEmail,
        String fullName,
        String phone,
        String city,
        String address,
        String note,
        BigDecimal subtotal,
        BigDecimal shippingFee,
        BigDecimal total,
        OrderStatus status,
        String paymentMethod,
        PaymentStatus paymentStatus,
        LocalDateTime createdAt,
        List<OrderItemResponse> items
) {
    public static OrderResponse fromEntity(Order order) {
        List<OrderItemResponse> itemResponses = order.getItems().stream()
                .map(OrderItemResponse::fromEntity)
                .toList();

        return new OrderResponse(
                order.getId(),
                order.getUser() != null ? order.getUser().getId() : null,
                order.getUser() != null ? order.getUser().getEmail() : null,
                order.getFullName(),
                order.getPhone(),
                order.getCity(),
                order.getAddress(),
                order.getNote(),
                order.getSubtotal(),
                order.getShippingFee(),
                order.getTotal(),
                order.getStatus(),
                order.getPaymentMethod(),
                order.getPaymentStatus(),
                order.getCreatedAt(),
                itemResponses
        );
    }
}
