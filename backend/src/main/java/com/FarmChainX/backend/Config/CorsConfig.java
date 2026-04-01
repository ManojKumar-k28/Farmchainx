package com.FarmChainX.backend.Config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class CorsConfig implements WebMvcConfigurer {

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        registry.addMapping("/**")
                .allowedOrigins("http://localhost:4200", "http://localhost:5173", "http://127.0.0.1:4200",
                        "http://127.0.0.1:5173")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH")
                .allowedHeaders("*")
                .allowCredentials(true);
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String userDir = System.getProperty("user.dir");
        Path rootPath = Paths.get(userDir);
        // If running inside backend folder, use parent as root
        if (rootPath.getFileName() != null && rootPath.getFileName().toString().equals("backend")) {
            rootPath = rootPath.getParent();
        }
        Path uploadPath = rootPath.resolve("uploads").toAbsolutePath().normalize();

        // Formulate a robust file: URL for Spring
        String location = uploadPath.toUri().toString();
        if (!location.endsWith("/")) {
            location += "/";
        }

        System.out.println("📂 Resource Mapping: /uploads/**  ➡️  " + location);

        registry.addResourceHandler("/uploads/**")
                .addResourceLocations(location);

        // Also map root filenames if they are requested without prefix
        registry.addResourceHandler("/*.jpg", "/*.png", "/*.jpeg", "/*.webp")
                .addResourceLocations(location);
    }
}