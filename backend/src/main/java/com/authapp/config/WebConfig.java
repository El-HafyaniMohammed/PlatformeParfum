package com.authapp.config;

import java.nio.file.Path;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Expose le dossier assets local via HTTP si des images sont servies depuis le backend.
 */
@Configuration
public class WebConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String parentAssets = Path.of("..", "frontend", "public", "assets").toAbsolutePath().normalize().toUri().toString();
        String localAssets = Path.of("frontend", "public", "assets").toAbsolutePath().normalize().toUri().toString();
        String fallbackAssets = Path.of("uploads", "assets").toAbsolutePath().normalize().toUri().toString();

        registry.addResourceHandler("/assets/**")
                .addResourceLocations(parentAssets, localAssets, fallbackAssets);
    }
}
