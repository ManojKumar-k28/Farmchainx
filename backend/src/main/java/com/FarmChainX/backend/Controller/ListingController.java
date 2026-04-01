package com.FarmChainX.backend.Controller;

import com.FarmChainX.backend.Dto.ApiResponse;
import com.FarmChainX.backend.Model.Crop;
import com.FarmChainX.backend.Model.Listing;
import com.FarmChainX.backend.Service.CropService;
import com.FarmChainX.backend.Service.ListingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping("/api/v1/listings")
public class ListingController {

    @Autowired
    private ListingService listingService;

    @Autowired
    private CropService cropService;

    // ✅ Marketplace: Only ACTIVE listings approved by distributor
    @GetMapping
    @Cacheable("marketplaceListings")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> getMarketplaceListings() {
        List<Map<String, Object>> response = new ArrayList<>();

        try {
            // 1. Efficiently fetch only ACTIVE listings
            List<Listing> activeListings = listingService.getActiveListings();
            if (activeListings == null || activeListings.isEmpty())
                return ResponseEntity.ok(ApiResponse.success(response));

            // 2. Extract uniquely needed Crop IDs and fetch in batch
            Set<Long> cropIds = new HashSet<>();
            for (Listing l : activeListings) {
                if (l.getCropId() != null) cropIds.add(l.getCropId());
            }

            Map<Long, Crop> cropMap = new HashMap<>();
            if (!cropIds.isEmpty()) {
                List<Crop> crops = cropService.getCropsByIds(new ArrayList<>(cropIds));
                for (Crop c : crops) {
                    cropMap.put(c.getCropId(), c);
                }
            }

            // 3. Assemble response items with priority for latest listing data
            for (Listing listing : activeListings) {
                Crop crop = cropMap.get(listing.getCropId());

                Map<String, Object> item = new HashMap<>();
                item.put("listingId", listing.getListingId());
                item.put("cropId", listing.getCropId());
                item.put("status", listing.getStatus());
                item.put("farmerId", listing.getFarmerId());
                item.put("batchId", listing.getBatchId());

                if (crop != null) {
                    item.put("cropName", crop.getCropName());
                    item.put("location", crop.getLocation());
                    item.put("qualityGrade", crop.getQualityGrade());
                    item.put("cropType", crop.getCropType());
                    
                    // Prioritize listing image (if not blank), fallback to crop image
                    String finalImageUrl = "/placeholder.png";
                    if (listing.getCropImageUrl() != null && !listing.getCropImageUrl().isBlank()) {
                        finalImageUrl = listing.getCropImageUrl();
                    } else if (crop.getCropImageUrl() != null && !crop.getCropImageUrl().isBlank()) {
                        finalImageUrl = crop.getCropImageUrl();
                    }
                    
                    item.put("cropImageUrl", finalImageUrl);

                    item.put("price", listing.getPrice() != null ? listing.getPrice() : 0);
                    item.put("quantity", listing.getQuantity() != null ? listing.getQuantity() : 0);
                    item.put("traceUrl", "/trace/" + (listing.getBatchId() != null ? listing.getBatchId() : ""));
                }

                response.add(item);
            }
        } catch (Exception e) {
            return ResponseEntity.internalServerError()
                    .body(ApiResponse.error("Failed to load marketplace: " + e.getMessage()));
        }

        return ResponseEntity.ok(ApiResponse.success(response));
    }

    // ✅ Farmer creates listing (PENDING status)
    @PostMapping
    @CacheEvict(value = { "marketplaceListings", "batches", "traces", "crops" }, allEntries = true)
    public ResponseEntity<ApiResponse<Listing>> createListing(@RequestBody Listing listing) {
        return ResponseEntity
                .ok(ApiResponse.success("Listing created", listingService.createOrActivateListing(listing)));
    }

    // ✅ Distributor approves listing (ACTIVE status)
    @PatchMapping("/{listingId}/approval")
    @CacheEvict(value = { "marketplaceListings", "batches", "traces", "crops" }, allEntries = true)
    public ResponseEntity<ApiResponse<Listing>> approveListing(
            @PathVariable Long listingId,
            @RequestParam String distributorId) {
        return ResponseEntity.ok(ApiResponse.success("Listing approved", listingService.approveListing(listingId, distributorId)));
    }
}
