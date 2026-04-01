package com.FarmChainX.backend.Config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import java.nio.file.Path;
import java.nio.file.Paths;

@Configuration
public class MvcConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        String userDir = System.getProperty("user.dir");
        Path rootPath = Paths.get(userDir);
        // If running inside backend folder, use parent as root
        if (rootPath.getFileName() != null && rootPath.getFileName().toString().equals("backend")) {
            rootPath = rootPath.getParent();
        }
        Path uploadPath = rootPath.resolve("uploads").toAbsolutePath().normalize();

        registry.addResourceHandler("/uploads/**")
                .addResourceLocations("file:" + uploadPath.toString() + "/");
    }
}
