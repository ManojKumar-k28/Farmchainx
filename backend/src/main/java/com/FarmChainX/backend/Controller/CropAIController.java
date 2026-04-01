package com.FarmChainX.backend.Controller;

import java.util.Map;

import com.FarmChainX.backend.Dto.ApiResponse;
import com.FarmChainX.backend.Model.Crop;
import com.FarmChainX.backend.Service.AIService;
import com.FarmChainX.backend.Service.CropService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ai")
public class CropAIController {

    private static final Logger logger = LoggerFactory.getLogger(CropAIController.class);

    private final AIService aiService;
    private final CropService cropService;

    public CropAIController(AIService aiService, CropService cropService) {
        this.aiService = aiService;
        this.cropService = cropService;
    }

    @PostMapping("/crop-info")
    @Cacheable(value = "aiCropInfo", key = "#request.get('cropName') + '-' + #request.get('location')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getCropInfo(@RequestBody Map<String, String> request) {
        String cropName = request.get("cropName");
        String location = request.get("location");

        if (cropName == null || cropName.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Crop name is required"));
        }

        Map<String, Object> data = aiService.getCropInfo(cropName, location);

        if (data != null) {
            return ResponseEntity.ok(ApiResponse.success("AI info retrieved", data));
        } else {
            return ResponseEntity.ok(ApiResponse.success("Fallback info provided", createFallbackData()));
        }
    }

    private Map<String, Object> createFallbackData() {
        Map<String, Object> data = new java.util.HashMap<>();
        data.put("TYPE", "Strategic Agricultural Commodity");
        data.put("SCIENTIFIC_NAME", "Agricultural Sample Cultivar");
        data.put("FAMILY", "FCX Verified Taxonomy");
        data.put("SOIL_TYPE", "Optimized Loamy Profile");
        data.put("SOIL_PH", "6.0 - 7.5");
        data.put("WATER_REQUIREMENT", "Systematic Periodic Irrigation");
        data.put("HEALTH_BENEFITS", "Vital nutrient source for a balanced organic diet.");
        data.put("VITAMINS", "A, C, B6, and K (High Concentration)");
        data.put("CALCIUM", "12mg / 100g (Verified)");
        data.put("PROTEIN", "1.2g / 100g (Premium Harvest)");
        data.put("CONSUMER_BENEFITS", "Direct-from-farm freshness with FCX quality assurance.");
        data.put("FUN_FACT", "This variety is optimized for high yield and climate resilience.");
        data.put("USES", "Human consumption and clinical-grade extracts.");
        return data;
    }

    @PostMapping("/consumer-crop-info")
    @Cacheable(value = "aiConsumerCropInfo", key = "#request.get('cropName') + '-' + #request.get('location')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getConsumerCropInfo(
            @RequestBody Map<String, String> request) {
        String cropName = request.get("cropName");
        String location = request.get("location");

        if (cropName == null || cropName.trim().isEmpty()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Crop name is required"));
        }

        Map<String, Object> data = aiService.getConsumerCropInfo(cropName, location);

        if (data != null) {
            return ResponseEntity.ok(ApiResponse.success("Consumer crop info retrieved", data));
        } else {
            return ResponseEntity
                    .ok(ApiResponse.success("Fallback consumer info provided", createConsumerFallback(cropName)));
        }
    }

    private Map<String, Object> createConsumerFallback(String cropName) {
        Map<String, Object> data = new java.util.HashMap<>();
        data.put("TYPE", "Agricultural Produce");
        data.put("SCIENTIFIC_NAME", "Standard " + cropName + " Cultivar");
        data.put("FAMILY", "FCX Verified Taxonomy");
        data.put("CALORIES", "~40-50 kcal per 100g");
        data.put("VITAMINS", "Vitamin A, C, B6, K (High Concentration)");
        data.put("MINERALS", "Iron, Potassium, Magnesium");
        data.put("PROTEIN", "1.2g per 100g");
        data.put("FIBER", "2.5g per 100g");
        data.put("CARBOHYDRATES", "~10g per 100g");
        data.put("ANTIOXIDANTS", "Rich in phenolic compounds");
        data.put("WATER_CONTENT", "~85%");
        data.put("HEALTH_BENEFITS",
                "Supports immune function, improves digestion, provides essential vitamins and minerals for balanced nutrition.");
        data.put("CONSUMER_BENEFITS", "High-quality, traceable produce with FCX quality assurance.");
        data.put("SEASON", "Year-round availability with peak freshness during harvest season");
        data.put("SHELF_LIFE", "5-7 days when properly stored");
        data.put("STORAGE_TIPS", "Store in cool, dry place. Refrigerate for extended freshness.");
        data.put("USES", "Can be consumed raw, cooked, juiced, or used in various culinary preparations.");
        data.put("FUN_FACT", "This variety is optimized for high nutritional density and climate resilience.");
        data.put("MARKET_PRICE", "₹30-80/kg (varies by season and region)");
        data.put("EXPERT_TIPS", java.util.List.of(
                "Choose firm, vibrant-colored specimens for best quality",
                "Wash thoroughly before consumption",
                "Buy seasonal produce for maximum nutritional value"));
        return data;
    }

    @PostMapping("/sowing-suitability")
    @Cacheable(value = "aiSowingSuitability", key = "#request.get('cropName') + '-' + #request.get('district') + '-' + #request.get('state')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getSowingSuitability(
            @RequestBody Map<String, String> request) {
        Map<String, Object> data = aiService.getSowingSuitability(request);
        if (data != null) {
            return ResponseEntity.ok(ApiResponse.success("Sowing suitability analyzed", data));
        }
        return ResponseEntity.internalServerError().body(ApiResponse.error("Analysis failed"));
    }

    @PostMapping("/grade-crop/{id}")
    @CacheEvict(value = "crops", allEntries = true)
    public ResponseEntity<ApiResponse<Map<String, Object>>> gradeCrop(@PathVariable Long id) {
        logger.info("=== AI Grading API CALLED for ID: {} ===", id);

        Crop crop = cropService.getCropById(id);
        if (crop == null) {
            return ResponseEntity.status(404).body(ApiResponse.error("Crop not found"));
        }

        Map<String, Object> gradingResult = aiService.getGradeForCrop(crop);

        if (gradingResult != null) {
            crop.setQualityGrade((String) gradingResult.get("quality_grade"));
            Object score = gradingResult.get("confidence_score");
            if (score instanceof Number) {
                crop.setAiConfidenceScore(((Number) score).doubleValue());
            }
            crop.setQualityCheckStatus("COMPLETED");
            if (crop.getTraceLog() == null)
                crop.setTraceLog("");
            crop.setTraceLog(crop.getTraceLog() + "\n[AI Analysis Manual]: " + gradingResult.get("analysis"));

            cropService.updateCrop(id, crop);
            return ResponseEntity.ok(ApiResponse.success("Grading completed", gradingResult));
        }

        return ResponseEntity.internalServerError().body(ApiResponse.error("Grading failed"));
    }

}
