package com.authapp.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * Données soumises lors de la validation d'une commande (paiement à la livraison).
 */
public class CreateOrderRequest {

    @NotBlank(message = "Le nom complet est obligatoire")
    @Size(max = 120, message = "Le nom complet ne doit pas dépasser 120 caractères")
    private String fullName;

    @NotBlank(message = "Le numéro de téléphone est obligatoire")
    @Size(min = 8, max = 30, message = "Le numéro de téléphone doit contenir entre 8 et 30 caractères")
    private String phone;

    @NotBlank(message = "La ville est obligatoire")
    @Size(max = 80, message = "La ville ne doit pas dépasser 80 caractères")
    private String city;

    @NotBlank(message = "L'adresse de livraison est obligatoire")
    @Size(max = 255, message = "L'adresse ne doit pas dépasser 255 caractères")
    private String address;

    @Size(max = 500, message = "La note ne doit pas dépasser 500 caractères")
    private String note;

    @NotEmpty(message = "Le panier ne peut pas être vide")
    @Valid
    private List<OrderItemRequest> items;

    public CreateOrderRequest() {
    }

    public CreateOrderRequest(
            String fullName,
            String phone,
            String city,
            String address,
            String note,
            List<OrderItemRequest> items
    ) {
        this.fullName = fullName;
        this.phone = phone;
        this.city = city;
        this.address = address;
        this.note = note;
        this.items = items;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getCity() {
        return city;
    }

    public void setCity(String city) {
        this.city = city;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public List<OrderItemRequest> getItems() {
        return items;
    }

    public void setItems(List<OrderItemRequest> items) {
        this.items = items;
    }
}
