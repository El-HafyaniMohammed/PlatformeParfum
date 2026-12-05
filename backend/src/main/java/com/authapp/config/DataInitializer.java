package com.authapp.config;

import com.authapp.model.Gender;
import com.authapp.model.Product;
import com.authapp.model.Role;
import com.authapp.model.User;
import com.authapp.repository.ProductRepository;
import com.authapp.repository.UserRepository;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Initialise le compte administrateur par défaut et le catalogue de parfums initial.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private static final String DEFAULT_ADMIN_EMAIL = "admin@test.com";
    private static final String DEFAULT_ADMIN_USERNAME = "admin";
    private static final String DEFAULT_ADMIN_PASSWORD = "admin123";

    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
            UserRepository userRepository,
            ProductRepository productRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.productRepository = productRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        seedAdminUser();
        seedPerfumes();
    }

    private void seedAdminUser() {
        if (!userRepository.existsByEmail(DEFAULT_ADMIN_EMAIL)
                && !userRepository.existsByUsername(DEFAULT_ADMIN_USERNAME)) {
            User admin = new User(
                    DEFAULT_ADMIN_USERNAME,
                    DEFAULT_ADMIN_EMAIL,
                    passwordEncoder.encode(DEFAULT_ADMIN_PASSWORD),
                    Role.ADMIN
            );
            userRepository.save(admin);
        }
    }

    private static final Map<String, String> SECONDARY_GALLERY_MAP = Map.of(
            "/assets/oud-imperial.jpg", "/assets/cuir-sahara.jpg",
            "/assets/rose-atlas.jpg", "/assets/jasmin-nuit.jpg",
            "/assets/cedre-nocturne.jpg", "/assets/vetiver-sauvage.jpg",
            "/assets/neroli-oranger.jpg", "/assets/figue-santal.jpg",
            "/assets/ambre-sultane.jpg", "/assets/oud-imperial.jpg",
            "/assets/vetiver-sauvage.jpg", "/assets/cedre-nocturne.jpg",
            "/assets/jasmin-nuit.jpg", "/assets/rose-atlas.jpg",
            "/assets/cuir-sahara.jpg", "/assets/ambre-sultane.jpg",
            "/assets/figue-santal.jpg", "/assets/musc-blanc.jpg",
            "/assets/musc-blanc.jpg", "/assets/neroli-oranger.jpg"
    );

    private void seedPerfumes() {
        if (productRepository.count() > 0) {
            migrateLegacySvgImageUrls();
            return;
        }

        List<Product> catalog = List.of(
                createProduct(
                        "Oud Impérial",
                        "Maison Sillage",
                        "Un extrait boisé et résineux aux accents fumés de bois d'agar, réchauffé par le safran rouge et l'ambre doré.",
                        new BigDecimal("1150.00"),
                        100,
                        Gender.MIXTE,
                        "Oriental Boisé",
                        "Safran, Cardamome, Poivre noir",
                        "Oud du Laos, Rose de Damas, Encens",
                        "Ambre gris, Bois de santal, Cuir",
                        14,
                        "/assets/oud-imperial.jpg",
                        true
                ),
                createProduct(
                        "Rose de l'Atlas",
                        "Atelier Marrakech",
                        "Une interprétation lumineuse de la rose centifolia cueillie à l'aube, adoucie par le miel blanc et le musc velouté.",
                        new BigDecimal("890.00"),
                        100,
                        Gender.FEMME,
                        "Floral",
                        "Bergamote, Litchi, Poire fraîche",
                        "Rose centifolia, Pivoine, Jasmin sambac",
                        "Musc blanc, Bois de cachemire, Vanille",
                        18,
                        "/assets/rose-atlas.jpg",
                        true
                ),
                createProduct(
                        "Cèdre Nocturne",
                        "Maison Sillage",
                        "Une signature masculine structurée mêlant cèdre de l'Atlas, vétiver terreux et fève tonka torréfiée.",
                        new BigDecimal("960.00"),
                        100,
                        Gender.HOMME,
                        "Boisé",
                        "Pamplemousse, Baies roses, Sauge",
                        "Cèdre de l'Atlas, Géranium, Lavande",
                        "Vétiver d'Haïti, Fève tonka, Mousse de chêne",
                        12,
                        "/assets/cedre-nocturne.jpg",
                        true
                ),
                createProduct(
                        "Néroli d'Oranger",
                        "Jardin Majorelle",
                        "La fraîcheur solaire des jardins d'agrumes méditerranéens portée par la fleur d'oranger et le petitgrain.",
                        new BigDecimal("640.00"),
                        75,
                        Gender.MIXTE,
                        "Hespéridé",
                        "Mandarine verte, Citron de Sicile, Petitgrain",
                        "Néroli, Fleur d'oranger, Thé blanc",
                        "Musc propre, Bois de cèdre clair",
                        22,
                        "/assets/neroli-oranger.jpg",
                        true
                ),
                createProduct(
                        "Ambre Sultane",
                        "Orient Privé",
                        "Un élixir opulent et enveloppant où la vanille de Madagascar rencontre le benjoin et le patchouli vieilli.",
                        new BigDecimal("1080.00"),
                        100,
                        Gender.FEMME,
                        "Oriental",
                        "Mandarine confite, Cannelle douce",
                        "Benjoin du Siam, Ciste labdanum, Iris",
                        "Vanille bourbon, Patchouli, Ambre chaud",
                        9,
                        "/assets/ambre-sultane.jpg",
                        false
                ),
                createProduct(
                        "Vétiver Sauvage",
                        "Maison Sillage",
                        "Un souffle aromatique vif et minéral, taillé pour les journées actives avec une tenue remarquable.",
                        new BigDecimal("720.00"),
                        100,
                        Gender.HOMME,
                        "Aromatique",
                        "Citron vert, Menthe froissée, Cardamome",
                        "Cyprès, Genièvre, Noix de muscade",
                        "Vétiver fumé, Ambroxan, Cèdre sec",
                        16,
                        "/assets/vetiver-sauvage.jpg",
                        false
                ),
                createProduct(
                        "Jasmin de Nuit",
                        "Atelier Marrakech",
                        "Un bouquet nocturne envoûtant de jasmin grandiflorum et de tubéreuse crémeuse sur fond boisé.",
                        new BigDecimal("820.00"),
                        50,
                        Gender.FEMME,
                        "Floral",
                        "Néroli, Mandarine, Poivre rose",
                        "Jasmin de nuit, Tubéreuse, Ylang-ylang",
                        "Santal crémeux, Vanille noire, Musc",
                        11,
                        "/assets/jasmin-nuit.jpg",
                        false
                ),
                createProduct(
                        "Cuir Sahara",
                        "Orient Privé",
                        "Un cuir noble patiné par les épices du désert et adouci par une touche de framboise noire et d'oliban.",
                        new BigDecimal("1290.00"),
                        100,
                        Gender.HOMME,
                        "Cuir",
                        "Thym rouge, Framboise noire, Safran",
                        "Oliban, Jasmin blanc, Daim",
                        "Cuir noir, Ambre sec, Bouleau",
                        6,
                        "/assets/cuir-sahara.jpg",
                        true
                ),
                createProduct(
                        "Figue & Santal",
                        "Jardin Majorelle",
                        "Une création mixte lactée et apaisante unissant la feuille de figuier croquante au bois de santal.",
                        new BigDecimal("490.00"),
                        50,
                        Gender.MIXTE,
                        "Boisé",
                        "Feuille de figuier, Bergamote, Galbanum",
                        "Figue mûre, Noix de coco verte, Iris",
                        "Bois de santal, Cèdre blanc, Tonka",
                        20,
                        "/assets/figue-santal.jpg",
                        false
                ),
                createProduct(
                        "Musc Blanc Absolu",
                        "Maison Sillage",
                        "Une caresse seconde peau pure et minimaliste aux aldéhydes soyeux et au coton musqué.",
                        new BigDecimal("440.00"),
                        50,
                        Gender.MIXTE,
                        "Musqué",
                        "Aldéhydes doux, Poire, Bergamote",
                        "Fleur de coton, Muguet, Amande",
                        "Musc blanc, Ambrette, Bois clair",
                        0,
                        "/assets/musc-blanc.jpg",
                        false
                )
        );

        productRepository.saveAll(catalog);
    }

    /**
     * Met à jour les anciens visuels vectoriels (/perfumes/*.svg) vers les photos réelles (/assets/*.jpg)
     * et initialise la galerie secondaire pour les parfums sans galerie.
     */
    private void migrateLegacySvgImageUrls() {
        List<Product> products = productRepository.findAll();
        List<Product> toUpdate = products.stream()
                .filter(p -> {
                    boolean needsSvgFix = p.getImageUrl() != null
                            && p.getImageUrl().startsWith("/perfumes/")
                            && p.getImageUrl().endsWith(".svg");
                    boolean needsGallery = p.getImageUrls() == null || p.getImageUrls().isEmpty();
                    return needsSvgFix || needsGallery;
                })
                .peek(p -> {
                    if (p.getImageUrl() != null
                            && p.getImageUrl().startsWith("/perfumes/")
                            && p.getImageUrl().endsWith(".svg")) {
                        p.setImageUrl(
                                p.getImageUrl()
                                        .replace("/perfumes/", "/assets/")
                                        .replaceAll("\\.svg$", ".jpg")
                        );
                    }
                    if (p.getImageUrls() == null || p.getImageUrls().isEmpty()) {
                        String primary = p.getImageUrl();
                        String secondary = SECONDARY_GALLERY_MAP.get(primary);
                        p.setImageUrls(secondary != null ? List.of(primary, secondary) : List.of(primary));
                    }
                })
                .toList();

        if (!toUpdate.isEmpty()) {
            productRepository.saveAll(toUpdate);
        }
    }

    private Product createProduct(
            String name,
            String brand,
            String description,
            BigDecimal price,
            int volumeMl,
            Gender gender,
            String family,
            String topNotes,
            String heartNotes,
            String baseNotes,
            int stock,
            String imageUrl,
            boolean featured
    ) {
        Product product = new Product();
        product.setName(name);
        product.setBrand(brand);
        product.setDescription(description);
        product.setPrice(price);
        product.setVolumeMl(volumeMl);
        product.setGender(gender);
        product.setFamily(family);
        product.setTopNotes(topNotes);
        product.setHeartNotes(heartNotes);
        product.setBaseNotes(baseNotes);
        product.setStock(stock);
        product.setImageUrl(imageUrl);
        String secondary = SECONDARY_GALLERY_MAP.get(imageUrl);
        product.setImageUrls(secondary != null ? List.of(imageUrl, secondary) : List.of(imageUrl));
        product.setFeatured(featured);
        product.setActive(true);
        return product;
    }
}
