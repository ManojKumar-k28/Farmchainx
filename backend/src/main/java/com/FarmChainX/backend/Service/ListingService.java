package com.FarmChainX.backend.Service;

import com.FarmChainX.backend.Model.Crop;
import com.FarmChainX.backend.Model.Listing;
import com.FarmChainX.backend.Repository.CropRepository;
import com.FarmChainX.backend.Repository.ListingRepository;
import jakarta.transaction.Transactional;
import org.springframework.context.annotation.Lazy;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ListingService {

    private final ListingRepository listingRepository;
    private final CropRepository cropRepository;
    private final BatchService batchService;

    public ListingService(ListingRepository listingRepository,
            CropRepository cropRepository,
            @Lazy BatchService batchService) {
        this.listingRepository = listingRepository;
        this.cropRepository = cropRepository;
        this.batchService = batchService;
    }

    // =================================================
    // ✅ Create or Activate a Listing
    @Transactional
    public Listing createOrActivateListing(Listing incoming) {

        Listing existing = listingRepository
                .findByBatchIdAndCropId(incoming.getBatchId(), incoming.getCropId());

        if (existing != null) {
            // Update existing listing
            existing.setQuantity(incoming.getQuantity());
            existing.setPrice(incoming.getPrice());
            existing.setStatus("PENDING_APPROVAL");
            existing.setUpdatedAt(LocalDateTime.now());

            // Sync crop image if missing
            if (existing.getCropImageUrl() == null && incoming.getCropId() != null) {
                cropRepository.findById(incoming.getCropId())
                        .ifPresent(crop -> existing.setCropImageUrl(crop.getCropImageUrl()));
            }

            // Inherit distributor from batch if batch is already handled
            batchService.getBatch(existing.getBatchId()).ifPresent(batch -> {
                if (batch.getDistributorId() != null) {
                    existing.setDistributorId(batch.getDistributorId());
                }
            });

            batchService.updateStatus(existing.getBatchId(), "LISTED", existing.getFarmerId());
            return listingRepository.save(existing);
        }

        // New listing: sync crop image
        if (incoming.getCropId() != null) {
            cropRepository.findById(incoming.getCropId())
                    .ifPresent(crop -> incoming.setCropImageUrl(crop.getCropImageUrl()));
        }

        incoming.setStatus("PENDING_APPROVAL");
        incoming.setCreatedAt(LocalDateTime.now());
        incoming.setUpdatedAt(LocalDateTime.now());

        Listing saved = listingRepository.save(incoming);
        
        // Inherit distributor if batch already has one
        batchService.getBatch(saved.getBatchId()).ifPresent(batch -> {
            if (batch.getDistributorId() != null) {
                saved.setDistributorId(batch.getDistributorId());
                listingRepository.save(saved);
            }
        });

        batchService.updateStatus(saved.getBatchId(), "LISTED", saved.getFarmerId());
        return saved;
    }

    // =================================================
    // ✅ Marketplace / Active Listings
    public List<Listing> getActiveListings() {
        return listingRepository.findByStatus("ACTIVE");
    }

    public List<Listing> getAllListings() {
        return listingRepository.findAll();
    }

    public Listing getListingById(Long id) {
        return listingRepository.findById(id).orElse(null);
    }

    public Listing getListingByBatchId(String batchId) {
        List<Listing> listings = listingRepository.findByBatchId(batchId);
        return listings.isEmpty() ? null : listings.get(0);
    }

    public Listing getListingByBatchIdAndCropId(String batchId, Long cropId) {
        return listingRepository.findByBatchIdAndCropId(batchId, cropId);
    }

    public Listing updateListing(Listing listing) {
        listing.setUpdatedAt(LocalDateTime.now());
        return listingRepository.save(listing);
    }

    public Listing approveListing(Long listingId, String distributorId) {
        Listing listing = getListingById(listingId);
        if (listing == null) {
            throw new RuntimeException("Listing not found");
        }
        listing.setStatus("ACTIVE");
        listing.setDistributorId(distributorId);
        listing.setUpdatedAt(LocalDateTime.now());
        return listingRepository.save(listing);
    }

    public boolean existsByCropId(Long cropId) {
        return listingRepository.existsByCropId(cropId);
    }

    // =================================================
    // ✅ Activate or Sync Listing from Crop
    public Listing activateListingFromCrop(Listing incoming, Crop crop) {

        Listing listing = listingRepository
                .findFirstByBatchId(incoming.getBatchId())
                .orElse(null);

        if (listing == null) {
            listing = new Listing();
            listing.setBatchId(incoming.getBatchId());
            listing.setCropId(incoming.getCropId());
            listing.setFarmerId(incoming.getFarmerId());
            listing.setCreatedAt(LocalDateTime.now());
        }

        // Always sync crop image & price
        listing.setCropImageUrl(crop.getCropImageUrl());
        listing.setPrice(crop.getPrice());
        listing.setQuantity(incoming.getQuantity());
        listing.setStatus("PENDING_APPROVAL");
        listing.setUpdatedAt(LocalDateTime.now());

        Listing saved = listingRepository.save(listing);
        
        // Inherit distributor if batch already has one
        batchService.getBatch(saved.getBatchId()).ifPresent(batch -> {
            if (batch.getDistributorId() != null) {
                saved.setDistributorId(batch.getDistributorId());
                listingRepository.save(saved);
            }
        });

        batchService.updateStatus(saved.getBatchId(), "LISTED", saved.getFarmerId());
        return saved;
    }

    // =================================================
    // ✅ Asynchronous Marketplace Sync (FAST RESPONSE)
    @Async
    public void syncMarketplaceAsync(com.FarmChainX.backend.Model.Crop crop, String traceStatus) {
        try {
            // Check if listing already exists
            Listing existing = listingRepository.findByBatchIdAndCropId(crop.getBatchId(), crop.getCropId());
            
            if (existing != null) {
                // Update existing listing quantity/price
                existing.setQuantity(crop.getQuantity() != null ? Double.parseDouble(crop.getQuantity()) : 0.0);
                existing.setPrice(crop.getPrice());
                
                if (crop.getCropImageUrl() != null && !crop.getCropImageUrl().isBlank()) {
                    existing.setCropImageUrl(crop.getCropImageUrl());
                }
                
                existing.setUpdatedAt(LocalDateTime.now());
                listingRepository.save(existing);
            }
            // We DO NOT automatically create a NEW listing here anymore 
            // the farmer should click "List Now" in the dashboard.
            
        } catch (Exception e) {
            System.err.println("⚠️ Background Sync Failure: " + e.getMessage());
        }
    }
}