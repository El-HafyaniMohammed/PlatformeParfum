package com.authapp.controller;

import com.authapp.dto.AdminCreateUserRequest;
import com.authapp.dto.AdminStatsResponse;
import com.authapp.dto.AdminUpdateUserRequest;
import com.authapp.dto.ImageUploadResponse;
import com.authapp.dto.OrderResponse;
import com.authapp.dto.ProductRequest;
import com.authapp.dto.ProductResponse;
import com.authapp.dto.SiteAdRequest;
import com.authapp.dto.SiteAdResponse;
import com.authapp.dto.SiteSettingsRequest;
import com.authapp.dto.SiteSettingsResponse;
import com.authapp.dto.UpdateOrderStatusRequest;
import com.authapp.dto.UpdateProductStockRequest;
import com.authapp.dto.UserResponse;
import com.authapp.model.OrderStatus;
import com.authapp.service.OrderService;
import com.authapp.service.ProductService;
import com.authapp.service.SiteContentService;
import com.authapp.service.SupabaseStorageService;
import com.authapp.service.UserService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * Endpoints réservés au rôle ADMIN (utilisateurs, catalogue parfums, images, commandes, statistiques).
 */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final UserService userService;
    private final ProductService productService;
    private final OrderService orderService;
    private final SupabaseStorageService supabaseStorageService;
    private final SiteContentService siteContentService;

    public AdminController(
            UserService userService,
            ProductService productService,
            OrderService orderService,
            SupabaseStorageService supabaseStorageService,
            SiteContentService siteContentService
    ) {
        this.userService = userService;
        this.productService = productService;
        this.orderService = orderService;
        this.supabaseStorageService = supabaseStorageService;
        this.siteContentService = siteContentService;
    }

    @GetMapping("/users")
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        return ResponseEntity.ok(userService.getAllUsers());
    }

    @PostMapping("/users")
    public ResponseEntity<UserResponse> createUser(@Valid @RequestBody AdminCreateUserRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.createUserByAdmin(request));
    }

    @PutMapping("/users/{id}")
    public ResponseEntity<UserResponse> updateUser(
            @PathVariable Long id,
            @Valid @RequestBody AdminUpdateUserRequest request,
            Authentication authentication
    ) {
        String currentEmail = authentication != null ? authentication.getName() : null;
        return ResponseEntity.ok(userService.updateUserByAdmin(id, request, currentEmail));
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<Void> deleteUser(
            @PathVariable Long id,
            Authentication authentication
    ) {
        String currentEmail = authentication != null ? authentication.getName() : null;
        userService.deleteUserByAdmin(id, currentEmail);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/stats")
    public ResponseEntity<AdminStatsResponse> getStats() {
        return ResponseEntity.ok(orderService.getAdminStats());
    }

    @GetMapping("/products")
    public ResponseEntity<List<ProductResponse>> getAllProducts() {
        return ResponseEntity.ok(productService.getAllProductsForAdmin());
    }

    @PostMapping("/products")
    public ResponseEntity<ProductResponse> createProduct(@Valid @RequestBody ProductRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(productService.createProduct(request));
    }

    @PutMapping("/products/{id}")
    public ResponseEntity<ProductResponse> updateProduct(
            @PathVariable Long id,
            @Valid @RequestBody ProductRequest request
    ) {
        return ResponseEntity.ok(productService.updateProduct(id, request));
    }

    @PatchMapping("/products/{id}/activate")
    public ResponseEntity<ProductResponse> activateProduct(@PathVariable Long id) {
        return ResponseEntity.ok(productService.activateProduct(id));
    }

    @PatchMapping("/products/{id}/stock")
    public ResponseEntity<ProductResponse> updateProductStock(
            @PathVariable Long id,
            @Valid @RequestBody UpdateProductStockRequest request
    ) {
        return ResponseEntity.ok(productService.updateProductStock(id, request.stock()));
    }

    @PatchMapping("/products/{id}/toggle-featured")
    public ResponseEntity<ProductResponse> toggleFeatured(@PathVariable Long id) {
        return ResponseEntity.ok(productService.toggleFeatured(id));
    }

    @DeleteMapping("/products/{id}")
    public ResponseEntity<ProductResponse> deactivateProduct(@PathVariable Long id) {
        return ResponseEntity.ok(productService.deactivateProduct(id));
    }

    @DeleteMapping("/products/{id}/permanent")
    public ResponseEntity<Void> deleteProductPermanently(@PathVariable Long id) {
        productService.deleteProductPermanently(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/upload")
    public ResponseEntity<ImageUploadResponse> uploadPerfumeImage(
            @RequestParam("file") MultipartFile file
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(supabaseStorageService.storePerfumeImage(file));
    }

    @GetMapping("/orders")
    public ResponseEntity<List<OrderResponse>> getAllOrders(
            @RequestParam(required = false) OrderStatus status
    ) {
        return ResponseEntity.ok(orderService.getAllOrders(status));
    }

    @PatchMapping("/orders/{id}/status")
    public ResponseEntity<OrderResponse> updateOrderStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateOrderStatusRequest request
    ) {
        return ResponseEntity.ok(orderService.updateOrderStatus(id, request.getStatus()));
    }

    @PutMapping("/site-settings")
    public ResponseEntity<SiteSettingsResponse> updateSiteSettings(
            @Valid @RequestBody SiteSettingsRequest request
    ) {
        return ResponseEntity.ok(siteContentService.updateSiteSettings(request));
    }

    @GetMapping("/ads")
    public ResponseEntity<List<SiteAdResponse>> getAllAds() {
        return ResponseEntity.ok(siteContentService.getAllAdsForAdmin());
    }

    @PostMapping("/ads")
    public ResponseEntity<SiteAdResponse> createAd(@Valid @RequestBody SiteAdRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(siteContentService.createAd(request));
    }

    @PutMapping("/ads/{id}")
    public ResponseEntity<SiteAdResponse> updateAd(
            @PathVariable Long id,
            @Valid @RequestBody SiteAdRequest request
    ) {
        return ResponseEntity.ok(siteContentService.updateAd(id, request));
    }

    @PatchMapping("/ads/{id}/toggle")
    public ResponseEntity<SiteAdResponse> toggleAd(@PathVariable Long id) {
        return ResponseEntity.ok(siteContentService.toggleAd(id));
    }

    @DeleteMapping("/ads/{id}")
    public ResponseEntity<Void> deleteAd(@PathVariable Long id) {
        siteContentService.deleteAd(id);
        return ResponseEntity.noContent().build();
    }
}
