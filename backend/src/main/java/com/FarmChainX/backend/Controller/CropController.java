package com.FarmChainX.backend.Controller;

import com.FarmChainX.backend.Dto.ApiResponse;
import com.FarmChainX.backend.Model.Crop;
import com.FarmChainX.backend.Service.CropService;

import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/crops")
public class CropController {

    private final CropService cropService;

    public CropController(CropService cropService) {
        this.cropService = cropService;
    }

    @PostMapping
    @CacheEvict(value = { "crops", "marketplaceListings", "batches", "traces" }, allEntries = true)
    public ResponseEntity<ApiResponse<Crop>> addCrop(@RequestBody Crop crop) {
        Crop saved = cropService.addCrop(crop);
        ApiResponse<Crop> response = ApiResponse.success("Crop added successfully", saved);
        response.addLink("self", "/api/v1/crops/" + saved.getCropId());
        response.addLink("batch", "/api/v1/batches/" + saved.getBatchId());
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Crop>> getCropById(@PathVariable Long id) {
        Crop crop = cropService.getCropById(id);
        if (crop == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error("Crop not found"));
        }
        return ResponseEntity.ok(ApiResponse.success(crop));
    }

    @GetMapping
    @Cacheable(value = "crops", key = "#farmerId + '-' + #batchId")
    public ResponseEntity<ApiResponse<List<Crop>>> getCrops(
            @RequestParam(required = false) String farmerId,
            @RequestParam(required = false) String batchId) {

        ApiResponse<List<Crop>> response;
        if (farmerId != null) {
            response = ApiResponse.success(cropService.getCropsByFarmer(farmerId));
        } else if (batchId != null) {
            response = ApiResponse.success(cropService.getCropsByBatchId(batchId));
        } else {
            response = ApiResponse.success(List.of());
        }

        return ResponseEntity.ok()
                .header("Cache-Control", "no-cache, no-store, must-revalidate")
                .header("Pragma", "no-cache")
                .header("Expires", "0")
                .body(response);
    }

    @PutMapping("/{id}")
    @CacheEvict(value = { "crops", "marketplaceListings", "batches", "traces" }, allEntries = true)
    public ResponseEntity<ApiResponse<Crop>> updateCrop(@PathVariable Long id, @RequestBody Crop crop) {
        Crop updated = cropService.updateCrop(id, crop);
        if (updated == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error("Crop not found"));
        }
        return ResponseEntity.ok(ApiResponse.success("Crop updated successfully", updated));
    }

    @DeleteMapping("/{id}")
    @CacheEvict(value = { "crops", "marketplaceListings", "batches", "traces" }, allEntries = true)
    public ResponseEntity<ApiResponse<String>> deleteCrop(@PathVariable Long id) {
        boolean deleted = cropService.deleteCrop(id);
        if (deleted) {
            return ResponseEntity.ok(ApiResponse.success("Crop deleted successfully", null));
        } else {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error("Crop not found"));
        }
    }

    @PatchMapping("/{id}/harvest")
    @CacheEvict(value = { "crops", "marketplaceListings", "batches", "traces" }, allEntries = true)
    public ResponseEntity<ApiResponse<Crop>> markHarvested(@PathVariable Long id,
            @RequestBody Map<String, Object> body) {
        String actualHarvestDate = (String) body.get("actualHarvestDate");
        Double actualYield = null;
        if (body.get("actualYield") != null) {
            Object v = body.get("actualYield");
            if (v instanceof Number)
                actualYield = ((Number) v).doubleValue();
            else {
                try {
                    actualYield = Double.parseDouble(v.toString());
                } catch (Exception ignored) {
                }
            }
        }
        Crop updated = cropService.markHarvested(id, actualHarvestDate, actualYield);
        if (updated == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error("Crop not found"));
        }
        return ResponseEntity.ok(ApiResponse.success("Crop marked as harvested", updated));
    }

    @PostMapping(value = "/with-image", consumes = "multipart/form-data")
    @CacheEvict(value = { "crops", "marketplaceListings", "batches", "traces" }, allEntries = true)
    public ResponseEntity<ApiResponse<Crop>> addCropWithImage(
            @RequestPart("crop") Crop crop,
            @RequestPart(value = "image", required = false) MultipartFile image) {
        try {
            if (crop == null) {
                throw new IllegalArgumentException("Crop data is required");
            }

            if (crop.getFarmerId() == null || crop.getFarmerId().isBlank()) {
                throw new IllegalArgumentException("farmerId is required");
            }

            if (image != null && !image.isEmpty()) {
                String imageUrl = cropService.saveCropImage(image);
                crop.setCropImageUrl(imageUrl);
            }

            crop.setQualityCheckStatus("PENDING");
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(ApiResponse.success("Crop with image added", cropService.addCrop(crop)));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.error(e.getMessage()));
        }
    }
    @PutMapping(value = "/with-image/{id}", consumes = "multipart/form-data")
    @CacheEvict(value = { "crops", "marketplaceListings", "batches", "traces" }, allEntries = true)
    public ResponseEntity<ApiResponse<Crop>> updateCropWithImage(
            @PathVariable Long id,
            @RequestPart("crop") Crop cropData,
            @RequestPart(value = "image", required = false) MultipartFile image) {
        try {
            Crop existing = cropService.getCropById(id);
            if (existing == null) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ApiResponse.error("Crop not found"));
            }

            // Sync basic fields from JSON part
            if (cropData.getCropName() != null) existing.setCropName(cropData.getCropName());
            if (cropData.getCropType() != null) existing.setCropType(cropData.getCropType());
            if (cropData.getVariety() != null) existing.setVariety(cropData.getVariety());
            if (cropData.getSowDate() != null) existing.setSowDate(cropData.getSowDate());
            if (cropData.getExpectedHarvestDate() != null) existing.setExpectedHarvestDate(cropData.getExpectedHarvestDate());
            if (cropData.getLocation() != null) existing.setLocation(cropData.getLocation());
            if (cropData.getPrice() != null) existing.setPrice(cropData.getPrice());
            if (cropData.getQuantity() != null) existing.setQuantity(cropData.getQuantity());
            if (cropData.getStatus() != null) existing.setStatus(cropData.getStatus());
            if (cropData.getDescription() != null) existing.setDescription(cropData.getDescription());

            // Handle New Image
            if (image != null && !image.isEmpty()) {
                String imageUrl = cropService.saveCropImage(image);
                existing.setCropImageUrl(imageUrl);
            }

            // Save via Service to trigger Side-effects (AI, Marketplace, Traceability)
            // Passing 'existing' as updatedCrop to cropService.updateCrop is fine now because of our blank-checks.
            Crop updated = cropService.updateCrop(id, existing);
            return ResponseEntity.ok(ApiResponse.success("Crop updated with synchronization", updated));

        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("Update failed: " + e.getMessage()));
        }
    }
}
