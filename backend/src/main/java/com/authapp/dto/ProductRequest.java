package com.authapp.dto;

import com.authapp.model.Gender;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

/**
 * Données de création ou mise à jour d'un parfum (espace Admin).
 * Seuls le nom, le prix, le volume, le genre et le stock sont obligatoires.
 */
public class ProductRequest {

    @NotBlank(message = "Le nom du parfum est obligatoire")
    @Size(max = 120, message = "Le nom ne doit pas dépasser 120 caractères")
    private String name;

    @Size(max = 100, message = "La marque ne doit pas dépasser 100 caractères")
    private String brand;

    @Size(max = 1000, message = "La description ne doit pas dépasser 1000 caractères")
    private String description;

    @NotNull(message = "Le prix en MAD est obligatoire")
    @DecimalMin(value = "1.00", message = "Le prix doit être d'au moins 1 MAD")
    private BigDecimal price;

    @NotNull(message = "Le volume en ml est obligatoire")
    @Min(value = 1, message = "Le volume doit être d'au moins 1 ml")
    private Integer volumeMl;

    @NotNull(message = "Le genre est obligatoire")
    private Gender gender;

    @Size(max = 50, message = "La famille olfactive ne doit pas dépasser 50 caractères")
    private String family;

    @Size(max = 255, message = "Les notes de tête ne doivent pas dépasser 255 caractères")
    private String topNotes;

    @Size(max = 255, message = "Les notes de cœur ne doivent pas dépasser 255 caractères")
    private String heartNotes;

    @Size(max = 255, message = "Les notes de fond ne doivent pas dépasser 255 caractères")
    private String baseNotes;

    @NotNull(message = "Le stock est obligatoire")
    @Min(value = 0, message = "Le stock ne peut pas être négatif")
    private Integer stock;

    private String imageUrl;

    private List<String> imageUrls;

    private boolean featured;

    private boolean active = true;

    public ProductRequest() {
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getBrand() {
        return brand;
    }

    public void setBrand(String brand) {
        this.brand = brand;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public Integer getVolumeMl() {
        return volumeMl;
    }

    public void setVolumeMl(Integer volumeMl) {
        this.volumeMl = volumeMl;
    }

    public Gender getGender() {
        return gender;
    }

    public void setGender(Gender gender) {
        this.gender = gender;
    }

    public String getFamily() {
        return family;
    }

    public void setFamily(String family) {
        this.family = family;
    }

    public String getTopNotes() {
        return topNotes;
    }

    public void setTopNotes(String topNotes) {
        this.topNotes = topNotes;
    }

    public String getHeartNotes() {
        return heartNotes;
    }

    public void setHeartNotes(String heartNotes) {
        this.heartNotes = heartNotes;
    }

    public String getBaseNotes() {
        return baseNotes;
    }

    public void setBaseNotes(String baseNotes) {
        this.baseNotes = baseNotes;
    }

    public Integer getStock() {
        return stock;
    }

    public void setStock(Integer stock) {
        this.stock = stock;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public List<String> getImageUrls() {
        return imageUrls;
    }

    public void setImageUrls(List<String> imageUrls) {
        this.imageUrls = imageUrls;
    }

    public boolean isFeatured() {
        return featured;
    }

    public void setFeatured(boolean featured) {
        this.featured = featured;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
