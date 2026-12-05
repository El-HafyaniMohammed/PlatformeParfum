package com.authapp.dto;

import com.authapp.model.OrderStatus;
import jakarta.validation.constraints.NotNull;

/**
 * Requête de mise à jour du statut d'une commande par l'administrateur.
 */
public class UpdateOrderStatusRequest {

    @NotNull(message = "Le nouveau statut est obligatoire")
    private OrderStatus status;

    public UpdateOrderStatusRequest() {
    }

    public UpdateOrderStatusRequest(OrderStatus status) {
        this.status = status;
    }

    public OrderStatus getStatus() {
        return status;
    }

    public void setStatus(OrderStatus status) {
        this.status = status;
    }
}
