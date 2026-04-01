package com.FarmChainX.backend.Service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.FarmChainX.backend.Model.BatchRecord;
import com.FarmChainX.backend.Model.Crop;
import com.FarmChainX.backend.Repository.BatchRecordRepository;
import com.FarmChainX.backend.Repository.CropRepository;

import org.springframework.web.multipart.MultipartFile;

@Service
public class CropService {

    private final CropRepository cropRepository;
    private final BatchRecordRepository batchRecordRepository;
    private final ListingService listingService;
    private final GradingService gradingService;
    private final NotificationEventService notificationEventService;
    private final TraceabilityService traceabilityService;

    public CropService(CropRepository cropRepository, 
            BatchRecordRepository batchRecordRepository,
            ListingService listingService, 
            GradingService gradingService,
            NotificationEventService notificationEventService,
            TraceabilityService traceabilityService) {
        this.cropRepository = cropRepository;
        this.batchRecordRepository = batchRecordRepository;
        this.listingService = listingService;
        this.gradingService = gradingService;
        this.notificationEventService = notificationEventService;
        this.traceabilityService = traceabilityService;
    }

    public Crop addCrop(Crop crop) {
        if (crop.getFarmerId() == null || crop.getFarmerId().isEmpty()) {
            throw new IllegalArgumentException("farmerId is required");
        }
        if (crop.getCropName() == null || crop.getCropName().isEmpty()) {
            throw new IllegalArgumentException("cropName is required");
        }
        if (crop.getPrice() == null) {
            throw new IllegalArgumentException("price is required");
        }
        if (crop.getQuantity() == null || crop.getQuantity().isEmpty()) {
            throw new IllegalArgumentException("quantity is required");
        }

        String batchId = crop.getBatchId();
        if (batchId == null || batchId.isEmpty()) {
            batchId = generateBatchId(crop.getCropType());
            crop.setBatchId(batchId);
        }

        LocalDateTime now = LocalDateTime.now();
        crop.setCreatedAt(now);
        crop.setUpdatedAt(now);

        if (crop.getStatus() == null || crop.getStatus().isBlank()) {
            crop.setStatus("SOWED");
        }

        String frontendBase = System.getProperty("farmchainx.frontend.url");
        if (frontendBase == null || frontendBase.isEmpty()) {
            frontendBase = "http://localhost:5173"; // default
        }
        if (crop.getQrCodeUrl() == null || crop.getQrCodeUrl().isEmpty()) {
            crop.setQrCodeUrl(frontendBase + "/trace/" + batchId);
        }

        Crop saved = cropRepository.save(crop);
        gradingService.autoGradeAsync(saved.getCropId());



        if (!batchRecordRepository.existsById(batchId)) {
            BatchRecord record = new BatchRecord();
            record.setBatchId(batchId);
            record.setFarmerId(crop.getFarmerId());
            record.setCropType(crop.getCropType());
            try {
                double qty = Double.parseDouble(crop.getQuantity());
                record.setTotalQuantity(qty);
            } catch (Exception e) {
                record.setTotalQuantity(0.0);
            }
            if (crop.getAiConfidenceScore() != null) {
                record.setAvgQualityScore(crop.getAiConfidenceScore());
            }
            record.setCreatedAt(LocalDateTime.now());
            batchRecordRepository.save(record);

            traceabilityService.recordTraceAsync(record, "PLANTED", crop.getFarmerId());
        } else {
            Optional<BatchRecord> existing = batchRecordRepository.findById(batchId);
            if (existing.isPresent()) {
                BatchRecord rec = existing.get();
                try {
                    double add = Double.parseDouble(crop.getQuantity());
                    rec.setTotalQuantity((rec.getTotalQuantity() == null ? 0.0 : rec.getTotalQuantity()) + add);
                } catch (Exception ignored) {
                }
                batchRecordRepository.save(rec);
            }
        }

        return saved;
    }

    private String generateBatchId(String cropType) {
        String cropCode = (cropType != null && cropType.length() >= 3)
                ? cropType.substring(0, 3).toUpperCase()
                : "CRP";
        String dateCode = java.time.LocalDate.now().format(java.time.format.DateTimeFormatter.ofPattern("yyMMdd"));
        int rand = (int) (Math.random() * 10000);
        String randomCode = String.format("%04d", rand);
        return String.format("FCX-%s-%s-%s", cropCode, dateCode, randomCode);
    }

    public List<Crop> getCropsByFarmer(String farmerId) {
        return cropRepository.findByFarmerId(farmerId);
    }

    public List<Crop> getCropsByBatchId(String batchId) {
        return cropRepository.findByBatchId(batchId);
    }

    public List<Crop> bulkUpdateCropStatusByBatch(String batchId, String status) {
        List<Crop> crops = cropRepository.findByBatchId(batchId);
        for (Crop c : crops) {
            c.setStatus(status);
            c.setUpdatedAt(LocalDateTime.now());
        }
        List<Crop> saved = cropRepository.saveAll(crops);

        if (batchRecordRepository.existsById(batchId)) {
            BatchRecord rec = batchRecordRepository.findById(batchId).get();
            rec.setStatus(status);
            if ("HARVESTED".equals(status) && rec.getHarvestDate() == null) {
                rec.setHarvestDate(LocalDate.now());
            }
            batchRecordRepository.save(rec);
        }
        return saved;
    }

    public List<Crop> bulkUpdateQualityByBatch(String batchId, String qualityGrade, Double confidenceScore) {
        List<Crop> crops = cropRepository.findByBatchId(batchId);
        for (Crop c : crops) {
            c.setQualityGrade(qualityGrade);
            if (confidenceScore != null)
                c.setAiConfidenceScore(confidenceScore);
            c.setUpdatedAt(LocalDateTime.now());
        }
        if (batchRecordRepository.existsById(batchId)) {
            BatchRecord rec = batchRecordRepository.findById(batchId).get();
            rec.setAvgQualityScore(confidenceScore);
            batchRecordRepository.save(rec);
        }
        return cropRepository.saveAll(crops);
    }

    @org.springframework.transaction.annotation.Transactional
    public Crop updateCrop(Long cropId, Crop updatedCrop) {
        Optional<Crop> existing = cropRepository.findById(cropId);

        if (existing.isEmpty())
            return null;

        Crop crop = existing.get();

        // ✅ Marketplace Modification Lock (Enrequested: can't modify if launched to market)
        if (listingService.existsByCropId(cropId)) {
            com.FarmChainX.backend.Model.Listing l = listingService.getListingByBatchIdAndCropId(crop.getBatchId(), cropId);
            if (l != null && "ACTIVE".equalsIgnoreCase(l.getStatus())) {
                throw new RuntimeException("This crop is currently live in the Marketplace and cannot be modified.");
            }
        }

        // ✅ Update BatchRecord if quantity changed
        if (updatedCrop.getQuantity() != null && !updatedCrop.getQuantity().equals(crop.getQuantity())) {
            String batchId = crop.getBatchId();
            if (batchId != null && batchRecordRepository.existsById(batchId)) {
                batchRecordRepository.findById(batchId).ifPresent(rec -> {
                    try {
                        double oldQty = parseDoubleSafe(crop.getQuantity());
                        double newQty = parseDoubleSafe(updatedCrop.getQuantity());
                        double currentTotal = rec.getTotalQuantity() != null ? rec.getTotalQuantity() : 0.0;
                        rec.setTotalQuantity(currentTotal - oldQty + newQty);
                        batchRecordRepository.save(rec);
                    } catch (Exception ignored) {}
                });
            }
        }

        if (updatedCrop.getCropName() != null) crop.setCropName(updatedCrop.getCropName());
        if (updatedCrop.getCropType() != null) {
            String oldType = crop.getCropType();
            crop.setCropType(updatedCrop.getCropType());
            // Sync CropType to BatchRecord if it changed
            if (!updatedCrop.getCropType().equals(oldType)) {
                String batchId = crop.getBatchId();
                if (batchId != null) {
                    batchRecordRepository.findById(batchId).ifPresent(rec -> {
                        rec.setCropType(updatedCrop.getCropType());
                        batchRecordRepository.save(rec);
                    });
                }
            }
        }
        if (updatedCrop.getVariety() != null) crop.setVariety(updatedCrop.getVariety());
        if (updatedCrop.getSowDate() != null) crop.setSowDate(updatedCrop.getSowDate());
        if (updatedCrop.getExpectedHarvestDate() != null) crop.setExpectedHarvestDate(updatedCrop.getExpectedHarvestDate());
        if (updatedCrop.getLocation() != null) crop.setLocation(updatedCrop.getLocation());
        if (updatedCrop.getEstimatedYield() != null) crop.setEstimatedYield(updatedCrop.getEstimatedYield());
        if (updatedCrop.getActualYield() != null) crop.setActualYield(updatedCrop.getActualYield());
        if (updatedCrop.getActualHarvestDate() != null) crop.setActualHarvestDate(updatedCrop.getActualHarvestDate());
        if (updatedCrop.getPrice() != null) crop.setPrice(updatedCrop.getPrice());
        if (updatedCrop.getQuantity() != null) crop.setQuantity(updatedCrop.getQuantity());
        if (updatedCrop.getDescription() != null) crop.setDescription(updatedCrop.getDescription());
        if (updatedCrop.getStatus() != null) {
            String oldStatus = crop.getStatus();
            crop.setStatus(updatedCrop.getStatus());
            // Sync Status to BatchRecord if it changed
            if (!updatedCrop.getStatus().equals(oldStatus)) {
                String batchId = crop.getBatchId();
                if (batchId != null) {
                    batchRecordRepository.findById(batchId).ifPresent(rec -> {
                        rec.setStatus(updatedCrop.getStatus());
                        if ("HARVESTED".equalsIgnoreCase(updatedCrop.getStatus()) && rec.getHarvestDate() == null) {
                            rec.setHarvestDate(LocalDate.now());
                        }
                        batchRecordRepository.save(rec);
                    });
                }
            }
        }
        if (updatedCrop.getCropImageUrl() != null && !updatedCrop.getCropImageUrl().isBlank()) {
            crop.setCropImageUrl(updatedCrop.getCropImageUrl());
        }
        if (updatedCrop.getQualityGrade() != null) crop.setQualityGrade(updatedCrop.getQualityGrade());
        if (updatedCrop.getAiConfidenceScore() != null) crop.setAiConfidenceScore(updatedCrop.getAiConfidenceScore());
        if (updatedCrop.getStage() != null) crop.setStage(updatedCrop.getStage());
        if (updatedCrop.getTraceLog() != null) crop.setTraceLog(updatedCrop.getTraceLog());
        crop.setUpdatedAt(LocalDateTime.now());

        Crop saved = cropRepository.save(crop);
        
        // ✅ ASYNC RECORD TRACE
        traceabilityService.recordTraceAsync(
            batchRecordRepository.findById(saved.getBatchId()).orElse(null), 
            "UPDATED", 
            saved.getFarmerId());

        gradingService.autoGradeAsync(saved.getCropId());
        
        // ✅ ASYNC SYNC TO MARKETPLACE
        listingService.syncMarketplaceAsync(saved, "UPDATED");

        // ✅ ASYNC NOTIFY USER
        notificationEventService.notifyUser(
            saved.getFarmerId(),
            "FARMER",
            "Harvest Data Synchronized",
            "The specific details for '" + saved.getCropName() + "' have been updated and synced with the network node.",
            "SYSTEM",
            saved.getCropId().toString()
        );
        
        return saved;
    }

    public Crop markHarvested(Long cropId, String actualHarvestDateStr, Double actualYield) {
        Optional<Crop> existing = cropRepository.findById(cropId);
        if (existing.isEmpty())
            return null;

        Crop crop = existing.get();
        crop.setStatus("HARVESTED");
        crop.setActualHarvestDate(actualHarvestDateStr);
        if (actualYield != null) {
            crop.setActualYield(String.valueOf(actualYield));
        }
        crop.setUpdatedAt(LocalDateTime.now());

        Crop saved = cropRepository.save(crop);
        gradingService.autoGradeAsync(saved.getCropId());

        String batchId = crop.getBatchId();
        if (batchId != null && !batchId.isEmpty() && batchRecordRepository.existsById(batchId)) {
            Optional<BatchRecord> br = batchRecordRepository.findById(batchId);
            if (br.isPresent()) {
                BatchRecord rec = br.get();
                if (rec.getHarvestDate() == null) {
                    try {
                        rec.setHarvestDate(LocalDate.parse(actualHarvestDateStr));
                    } catch (Exception ignored) {
                    }
                }
                rec.setStatus("HARVESTED");
                batchRecordRepository.save(rec);

                // ✅ Record Trace
                traceabilityService.recordTraceAsync(rec, "HARVESTED", crop.getFarmerId());
            }
        }

        return cropRepository.save(crop);
    }

    public boolean deleteCrop(Long cropId) {
        if (!cropRepository.existsById(cropId))
            return false;
        cropRepository.deleteById(cropId);
        return true;
    }

    public List<Crop> getCropsByIds(List<Long> ids) {
        return cropRepository.findAllById(ids);
    }

    public Crop getCropById(Long id) {
        return cropRepository.findById(id).orElse(null);
    }

    public String saveCropImage(MultipartFile image) throws IOException {
        if (image == null || image.isEmpty())
            return null;

        String userDir = System.getProperty("user.dir");
        Path rootPath = Paths.get(userDir);
        // If running inside backend folder, use parent as root
        if (rootPath.getFileName() != null && rootPath.getFileName().toString().equals("backend")) {
            rootPath = rootPath.getParent();
        }
        Path uploadDir = rootPath.resolve("uploads").toAbsolutePath().normalize();

        if (!Files.exists(uploadDir)) {
            Files.createDirectories(uploadDir);
        }

        String fileName = UUID.randomUUID() + "_" + image.getOriginalFilename();
        Path filePath = uploadDir.resolve(fileName);
        Files.write(filePath, image.getBytes());

        // Return public URL path
        return "/uploads/" + fileName;
    }

    private Double parseDoubleSafe(String val) {
        if (val == null || val.isBlank())
            return 0.0;
        try {
            return Double.parseDouble(val.trim());
        } catch (Exception e) {
            return 0.0;
        }
    }
}