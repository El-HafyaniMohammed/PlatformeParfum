package com.authapp.controller;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.greaterThanOrEqualTo;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.authapp.dto.AdminCreateUserRequest;
import com.authapp.dto.AdminUpdateUserRequest;
import com.authapp.dto.CreateOrderRequest;
import com.authapp.dto.LoginRequest;
import com.authapp.dto.OrderItemRequest;
import com.authapp.dto.ProductRequest;
import com.authapp.dto.RegisterRequest;
import com.authapp.dto.SiteAdRequest;
import com.authapp.dto.SiteSettingsRequest;
import com.authapp.dto.UpdateOrderStatusRequest;
import com.authapp.dto.UpdateProductStockRequest;
import com.authapp.model.Gender;
import com.authapp.model.OrderStatus;
import com.authapp.model.Product;
import com.authapp.model.Role;
import com.authapp.model.User;
import com.authapp.repository.OrderRepository;
import com.authapp.repository.ProductRepository;
import com.authapp.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.web.client.RestTemplate;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ParfumCatalogAndOrderTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ProductRepository productRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RestTemplate supabaseRestTemplate;

    @BeforeEach
    void setUp() {
        orderRepository.deleteAll();
        userRepository.findAll().stream()
                .filter(user -> !"admin@test.com".equals(user.getEmail()))
                .forEach(userRepository::delete);
    }

    @Test
    void publicCatalog_shouldReturnSeededPerfumesAndSupportFilters() throws Exception {
        mockMvc.perform(get("/api/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content", hasSize(greaterThanOrEqualTo(5))))
                .andExpect(jsonPath("$.totalElements", greaterThanOrEqualTo(9)));

        mockMvc.perform(get("/api/products")
                        .param("gender", "FEMME")
                        .param("search", "Rose"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[*].name", hasItem("Rose de l'Atlas")));

        mockMvc.perform(get("/api/products/families"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasItem("Floral")));
    }

    @Test
    void adminProductCrud_shouldCreateUpdateAndDeactivatePerfume() throws Exception {
        String adminToken = loginAs("admin@test.com", "admin123");

        ProductRequest createReq = buildSampleProductRequest("Iris Velours", 15);
        MvcResult createResult = mockMvc.perform(post("/api/admin/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Iris Velours"))
                .andExpect(jsonPath("$.active").value(true))
                .andReturn();

        long createdId = objectMapper.readTree(createResult.getResponse().getContentAsString())
                .get("id").asLong();

        ProductRequest updateReq = buildSampleProductRequest("Iris Velours Intense", 10);
        updateReq.setPrice(new BigDecimal("990.00"));

        mockMvc.perform(put("/api/admin/products/" + createdId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Iris Velours Intense"))
                .andExpect(jsonPath("$.price").value(990.00));

        mockMvc.perform(delete("/api/admin/products/" + createdId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        mockMvc.perform(get("/api/products/" + createdId))
                .andExpect(status().isNotFound());
    }

    @Test
    void guestOrderAndShippingFeeAndStockDecrement_shouldWorkEndToEnd() throws Exception {
        Product product = createAndSaveProduct("Test Citrus", new BigDecimal("300.00"), 5);

        CreateOrderRequest orderReq = new CreateOrderRequest(
                "Salma Bennani",
                "0612345678",
                "Casablanca",
                "24 Boulevard d'Anfa",
                "Appeler avant livraison",
                List.of(new OrderItemRequest(product.getId(), 1))
        );

        mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(orderReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.subtotal").value(300.00))
                .andExpect(jsonPath("$.shippingFee").value(35.00))
                .andExpect(jsonPath("$.total").value(335.00))
                .andExpect(jsonPath("$.status").value("PENDING"))
                .andExpect(jsonPath("$.paymentMethod").value("CASH_ON_DELIVERY"))
                .andExpect(jsonPath("$.paymentStatus").value("UNPAID"));

        Product updated = productRepository.findById(product.getId()).orElseThrow();
        assertEquals(4, updated.getStock());

        CreateOrderRequest overStockReq = new CreateOrderRequest(
                "Salma Bennani",
                "0612345678",
                "Casablanca",
                "24 Boulevard d'Anfa",
                null,
                List.of(new OrderItemRequest(product.getId(), 10))
        );

        mockMvc.perform(post("/api/orders")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(overStockReq)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void authenticatedOrderLifecycle_shouldHandleDeliveryPaidCancellationStockRestoreAndStats() throws Exception {
        Product product = createAndSaveProduct("Santal Royal", new BigDecimal("600.00"), 4);

        RegisterRequest register = new RegisterRequest("karim", "karim@example.com", "secret123");
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(register)))
                .andExpect(status().isCreated());

        String userToken = loginAs("karim@example.com", "secret123");
        String adminToken = loginAs("admin@test.com", "admin123");

        // Order 1: free shipping (>= 500 MAD), will be delivered -> PAID
        CreateOrderRequest order1Req = new CreateOrderRequest(
                "Karim El Idrissi",
                "0661001122",
                "Rabat",
                "12 Avenue Mohammed V",
                null,
                List.of(new OrderItemRequest(product.getId(), 2))
        );

        MvcResult order1Result = mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(order1Req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.shippingFee").value(0.00))
                .andExpect(jsonPath("$.total").value(1200.00))
                .andReturn();

        long order1Id = objectMapper.readTree(order1Result.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/api/orders/my")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].id").value(order1Id));

        // Invalid transition PENDING -> DELIVERED
        mockMvc.perform(patch("/api/admin/orders/" + order1Id + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateOrderStatusRequest(OrderStatus.DELIVERED))))
                .andExpect(status().isBadRequest());

        // Valid chain: PENDING -> CONFIRMED -> SHIPPED -> DELIVERED
        for (OrderStatus next : List.of(OrderStatus.CONFIRMED, OrderStatus.SHIPPED, OrderStatus.DELIVERED)) {
            mockMvc.perform(patch("/api/admin/orders/" + order1Id + "/status")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new UpdateOrderStatusRequest(next))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value(next.name()));
        }

        mockMvc.perform(get("/api/orders/" + order1Id)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.paymentStatus").value("PAID"));

        // Order 2: cancelled -> stock restored
        CreateOrderRequest order2Req = new CreateOrderRequest(
                "Karim El Idrissi",
                "0661001122",
                "Rabat",
                "12 Avenue Mohammed V",
                null,
                List.of(new OrderItemRequest(product.getId(), 1))
        );
        MvcResult order2Result = mockMvc.perform(post("/api/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(order2Req)))
                .andExpect(status().isCreated())
                .andReturn();

        long order2Id = objectMapper.readTree(order2Result.getResponse().getContentAsString()).get("id").asLong();
        assertEquals(1, productRepository.findById(product.getId()).orElseThrow().getStock());

        mockMvc.perform(patch("/api/admin/orders/" + order2Id + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateOrderStatusRequest(OrderStatus.CANCELLED))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CANCELLED"));

        assertEquals(2, productRepository.findById(product.getId()).orElseThrow().getStock());

        // Admin stats
        mockMvc.perform(get("/api/admin/stats")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalOrders").value(2))
                .andExpect(jsonPath("$.revenueDelivered").value(1200.00))
                .andExpect(jsonPath("$.pendingOrders").value(0));
    }

    @Test
    void adminProductLifecycle_shouldActivateUpdateStockToggleFeaturedAndDeletePermanent() throws Exception {
        String adminToken = loginAs("admin@test.com", "admin123");

        ProductRequest createReq = buildSampleProductRequest("Ambre Test", 8);
        MvcResult createResult = mockMvc.perform(post("/api/admin/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andReturn();

        long id = objectMapper.readTree(createResult.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(delete("/api/admin/products/" + id)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        mockMvc.perform(patch("/api/admin/products/" + id + "/activate")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(true));

        mockMvc.perform(patch("/api/admin/products/" + id + "/stock")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new UpdateProductStockRequest(25))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stock").value(25));

        mockMvc.perform(patch("/api/admin/products/" + id + "/toggle-featured")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.featured").value(false));

        mockMvc.perform(delete("/api/admin/products/" + id + "/permanent")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());

        mockMvc.perform(get("/api/products/" + id))
                .andExpect(status().isNotFound());
    }

    @Test
    void adminUserCrud_shouldCreateUpdatePreventSelfDemoteAndDelete() throws Exception {
        String adminToken = loginAs("admin@test.com", "admin123");
        User admin = userRepository.findByEmail("admin@test.com").orElseThrow();

        AdminCreateUserRequest createReq = new AdminCreateUserRequest();
        createReq.setUsername("nadia_client");
        createReq.setEmail("nadia@example.com");
        createReq.setPassword("secret123");
        createReq.setRole(Role.USER);

        MvcResult createResult = mockMvc.perform(post("/api/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.username").value("nadia_client"))
                .andExpect(jsonPath("$.role").value("USER"))
                .andReturn();

        long createdUserId = objectMapper.readTree(createResult.getResponse().getContentAsString())
                .get("id").asLong();

        AdminUpdateUserRequest updateReq = new AdminUpdateUserRequest();
        updateReq.setUsername("nadia_manager");
        updateReq.setEmail("nadia.manager@example.com");
        updateReq.setRole(Role.ADMIN);

        mockMvc.perform(put("/api/admin/users/" + createdUserId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("nadia_manager"))
                .andExpect(jsonPath("$.role").value("ADMIN"));

        // Prevent self-demotion and self-deletion
        AdminUpdateUserRequest selfDemote = new AdminUpdateUserRequest();
        selfDemote.setUsername(admin.getUsername());
        selfDemote.setEmail(admin.getEmail());
        selfDemote.setRole(Role.USER);

        mockMvc.perform(put("/api/admin/users/" + admin.getId())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(selfDemote)))
                .andExpect(status().isBadRequest());

        mockMvc.perform(delete("/api/admin/users/" + admin.getId())
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());

        mockMvc.perform(delete("/api/admin/users/" + createdUserId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());
    }

    @Test
    void adminImageUpload_shouldUploadToPrivateSupabaseBucketPersistStoragePathAndSignOnRead() throws Exception {
        String adminToken = loginAs("admin@test.com", "admin123");

        MockRestServiceServer mockServer = MockRestServiceServer.bindTo(supabaseRestTemplate).build();

        mockServer.expect(requestTo(org.hamcrest.Matchers.startsWith(
                        "https://test-project.supabase.co/storage/v1/object/perfume-images/perfumes/test-flacon-")))
                .andExpect(method(org.springframework.http.HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer test-service-role-key"))
                .andExpect(header("apikey", "test-service-role-key"))
                .andRespond(withSuccess("{\"Key\":\"perfume-images/perfumes/test-flacon.jpg\"}", MediaType.APPLICATION_JSON));

        mockServer.expect(requestTo(org.hamcrest.Matchers.startsWith(
                        "https://test-project.supabase.co/storage/v1/object/sign/perfume-images/perfumes/test-flacon-")))
                .andExpect(method(org.springframework.http.HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer test-service-role-key"))
                .andRespond(withSuccess(
                        "{\"signedURL\":\"/object/sign/perfume-images/perfumes/test-flacon-abc.jpg?token=signed123\"}",
                        MediaType.APPLICATION_JSON));

        mockServer.expect(requestTo(
                        "https://test-project.supabase.co/storage/v1/object/sign/perfume-images/perfumes/test-flacon-abc.jpg"))
                .andExpect(method(org.springframework.http.HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer test-service-role-key"))
                .andRespond(withSuccess(
                        "{\"signedURL\":\"/object/sign/perfume-images/perfumes/test-flacon-abc.jpg?token=signed123\"}",
                        MediaType.APPLICATION_JSON));

        MockMultipartFile validFile = new MockMultipartFile(
                "file",
                "test-flacon.jpg",
                "image/jpeg",
                new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 0x00}
        );

        MvcResult uploadResult = mockMvc.perform(multipart("/api/admin/upload")
                        .file(validFile)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.fileName", startsWith("test-flacon-")))
                .andExpect(jsonPath("$.storagePath", startsWith("supabase://perfumes/test-flacon-")))
                .andExpect(jsonPath("$.imageUrl", containsString("/storage/v1/object/sign/perfume-images/")))
                .andReturn();

        JsonNode uploadJson = objectMapper.readTree(uploadResult.getResponse().getContentAsString());
        String signedImageUrl = uploadJson.get("imageUrl").asText();

        // Saving a product with the signed URL must strip the token and persist ONLY the canonical storage path
        ProductRequest req = new ProductRequest();
        req.setName("Parfum Supabase");
        req.setPrice(new BigDecimal("550.00"));
        req.setVolumeMl(15);
        req.setGender(Gender.MIXTE);
        req.setStock(5);
        req.setImageUrls(List.of(signedImageUrl));
        req.setActive(true);

        MvcResult createdProductRes = mockMvc.perform(post("/api/admin/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.imageUrl", containsString("/storage/v1/object/sign/perfume-images/")))
                .andReturn();

        mockServer.verify();

        long createdId = objectMapper.readTree(createdProductRes.getResponse().getContentAsString())
                .get("id").asLong();
        Product savedEntity = productRepository.findById(createdId).orElseThrow();
        assertEquals("supabase://perfumes/test-flacon-abc.jpg", savedEntity.getImageUrl());
        assertFalse(savedEntity.getImageUrl().contains("token="));
        productRepository.deleteById(createdId);

        // Unsupported MIME type must be rejected
        MockMultipartFile invalidFile = new MockMultipartFile(
                "file",
                "notes.txt",
                "text/plain",
                "hello".getBytes()
        );

        mockMvc.perform(multipart("/api/admin/upload")
                        .file(invalidFile)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());
    }

    @Test
    void adminCreateMinimalDecantWithMultipleImages_shouldAllowOptionalFieldsAndSmallVolumes() throws Exception {
        String adminToken = loginAs("admin@test.com", "admin123");

        ProductRequest minimalReq = new ProductRequest();
        minimalReq.setName("Décant Oud 3ml");
        minimalReq.setPrice(new BigDecimal("95.00"));
        minimalReq.setVolumeMl(3);
        minimalReq.setGender(Gender.MIXTE);
        minimalReq.setStock(20);
        minimalReq.setImageUrls(List.of(
                "/assets/oud-imperial.jpg",
                "/assets/cuir-sahara.jpg",
                "/assets/ambre-sultane.jpg"
        ));
        minimalReq.setActive(true);

        mockMvc.perform(post("/api/admin/products")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(minimalReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Décant Oud 3ml"))
                .andExpect(jsonPath("$.volumeMl").value(3))
                .andExpect(jsonPath("$.imageUrl").value("/assets/oud-imperial.jpg"))
                .andExpect(jsonPath("$.imageUrls", hasSize(3)));
    }

    @Test
    void siteSettingsAndAdsCrud_shouldAllowAdminUpdatesAndPublicListing() throws Exception {
        String adminToken = loginAs("admin@test.com", "admin123");

        // Public site settings returns defaults initially
        mockMvc.perform(get("/api/site/settings"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.heroImageUrl").value("/assets/cuir-sahara.jpg"));

        SiteSettingsRequest settingsReq = new SiteSettingsRequest();
        settingsReq.setHeroImageUrl("/assets/rose-atlas.jpg");
        settingsReq.setHeroEyebrow("Édition Spéciale");
        settingsReq.setHeroTitle("Rose Royale");
        settingsReq.setHeroSubtitle("Distillation artisanale.");
        settingsReq.setHeroCtaLabel("EXPLORER");

        mockMvc.perform(put("/api/admin/site-settings")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(settingsReq)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.heroImageUrl").value("/assets/rose-atlas.jpg"))
                .andExpect(jsonPath("$.heroTitle").value("Rose Royale"));

        // Create an ad and verify public /api/site/ads lists only active ads
        SiteAdRequest adReq = new SiteAdRequest();
        adReq.setTitle("Livraison Offerte");
        adReq.setSubtitle("Dès 500 MAD");
        adReq.setBadgeText("PROMO");
        adReq.setImageUrl("/assets/oud-imperial.jpg");
        adReq.setTargetUrl("/#catalog");
        adReq.setCtaLabel("Profiter");
        adReq.setDisplayStyle("FLOATING");
        adReq.setActive(true);

        MvcResult adRes = mockMvc.perform(post("/api/admin/ads")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(adReq)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Livraison Offerte"))
                .andReturn();

        long adId = objectMapper.readTree(adRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/api/site/ads"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].title", hasItem("Livraison Offerte")));

        // Toggle inactive -> excluded from public /api/site/ads
        mockMvc.perform(patch("/api/admin/ads/" + adId + "/toggle")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        mockMvc.perform(get("/api/site/ads"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(0)));

        mockMvc.perform(delete("/api/admin/ads/" + adId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isNoContent());
    }

    private Product createAndSaveProduct(String name, BigDecimal price, int stock) {
        Product product = new Product();
        product.setName(name);
        product.setBrand("Maison Test");
        product.setDescription("Description de test");
        product.setPrice(price);
        product.setVolumeMl(100);
        product.setGender(Gender.MIXTE);
        product.setFamily("Boisé");
        product.setTopNotes("Bergamote");
        product.setHeartNotes("Santal");
        product.setBaseNotes("Musc");
        product.setStock(stock);
        product.setImageUrl("/assets/oud-imperial.jpg");
        product.setFeatured(false);
        product.setActive(true);
        return productRepository.save(product);
    }

    private ProductRequest buildSampleProductRequest(String name, int stock) {
        ProductRequest req = new ProductRequest();
        req.setName(name);
        req.setBrand("Maison Sillage");
        req.setDescription("Extrait poudré d'iris et de bois blancs.");
        req.setPrice(new BigDecimal("850.00"));
        req.setVolumeMl(100);
        req.setGender(Gender.FEMME);
        req.setFamily("Floral");
        req.setTopNotes("Bergamote, Poivre rose");
        req.setHeartNotes("Iris, Violette");
        req.setBaseNotes("Cèdre blanc, Musc");
        req.setStock(stock);
        req.setImageUrl("/assets/rose-atlas.jpg");
        req.setFeatured(true);
        req.setActive(true);
        return req;
    }

    private String loginAs(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest(email, password))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode root = objectMapper.readTree(res.getResponse().getContentAsString());
        return root.get("token").asText();
    }
}
