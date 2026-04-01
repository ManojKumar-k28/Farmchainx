package com.FarmChainX.backend.Service;

import com.FarmChainX.backend.Model.BatchRecord;
import com.FarmChainX.backend.Model.BatchTrace;
import com.FarmChainX.backend.Model.Crop;
import com.FarmChainX.backend.Model.Listing;
import com.FarmChainX.backend.Repository.BatchRecordRepository;
import com.FarmChainX.backend.Repository.CropRepository;
import com.FarmChainX.backend.Repository.ListingRepository;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class BatchService {

    private final BatchRecordRepository batchRecordRepository;
    private final CropRepository cropRepository;
    private final ListingRepository listingRepository;
    private final ListingService listingService;
    private final NotificationEventService notificationEventService;
    private final TraceabilityService traceabilityService;

    public BatchService(BatchRecordRepository batchRecordRepository,
            CropRepository cropRepository,
            ListingRepository listingRepository,
            ListingService listingService,
            NotificationEventService notificationEventService,
            TraceabilityService traceabilityService) {
        this.batchRecordRepository = batchRecordRepository;
        this.cropRepository = cropRepository;
        this.listingRepository = listingRepository;
        this.listingService = listingService;
        this.notificationEventService = notificationEventService;
        this.traceabilityService = traceabilityService;
    }

    // ------------------- CREATE NEW BATCH -------------------
    public BatchRecord createBatch(BatchRecord batch) {
        if (batch.getFarmerId() == null || batch.getFarmerId().isEmpty())
            throw new RuntimeException("Farmer ID is required");
        if (batch.getCropType() == null || batch.getCropType().isEmpty())
            throw new RuntimeException("Crop type is required");

        if (batch.getBatchId() == null || batch.getBatchId().isEmpty())
            batch.setBatchId(generateBatchId(batch.getCropType()));

        if (batch.getStatus() == null)
            batch.setStatus("PLANTED");

        if (batch.getCreatedAt() == null)
            batch.setCreatedAt(LocalDateTime.now());
        if (batch.getUpdatedAt() == null)
            batch.setUpdatedAt(LocalDateTime.now());

        if ("HARVESTED".equalsIgnoreCase(batch.getStatus()) && batch.getHarvestDate() == null)
            batch.setHarvestDate(LocalDate.now());

        BatchRecord saved = batchRecordRepository.save(batch);
        traceabilityService.recordTraceAsync(saved, "PLANTED", batch.getFarmerId());
        return saved;
    }

    // ------------------- GET SINGLE BATCH -------------------
    public Optional<BatchRecord> getBatch(String batchId) {
        return batchRecordRepository.findById(batchId);
    }

    // ------------------- GET BATCHES BY FARMER -------------------
    public List<BatchRecord> getBatchesByFarmer(String farmerId) {
        return batchRecordRepository.findByFarmerId(farmerId);
    }

    // ------------------- GET CROPS FOR BATCH -------------------
    public List<Crop> getCropsForBatch(String batchId) {
        return cropRepository.findByBatchId(batchId);
    }

    // ------------------- DISTRIBUTOR PENDING BATCHES -------------------
    public List<BatchRecord> getPendingBatchesForDistributor() {
        // 1. Get batches with traditionally "pending" statuses
        Map<String, BatchRecord> batchMap = new HashMap<>();
        
        batchRecordRepository.findByStatusIn(
                List.of("HARVESTED", "SUBMITTED_FOR_APPROVAL", "LISTED"))
                .forEach(b -> batchMap.put(b.getBatchId(), b));

        // 2. Also include batches that have any listings with PENDING_APPROVAL status
        List<Listing> pendingListings = listingRepository.findByStatus("PENDING_APPROVAL");
        for (Listing l : pendingListings) {
            if (!batchMap.containsKey(l.getBatchId())) {
                batchRecordRepository.findById(l.getBatchId()).ifPresent(b -> batchMap.put(b.getBatchId(), b));
            }
        }

        List<BatchRecord> result = batchMap.values().stream()
                .filter(b -> !Boolean.TRUE.equals(b.getBlocked()))
                .filter(b -> {
                    List<Crop> activeCrops = cropRepository.findByBatchId(b.getBatchId())
                            .stream()
                            .filter(c -> !Boolean.TRUE.equals(c.getBlocked()))
                            .toList();
                    return !activeCrops.isEmpty();
                })
                .sorted(Comparator.comparing(BatchRecord::getBatchId).reversed())
                .toList();

        System.out.println("📦 FCX LOGistics: " + result.size() + " pending batches found for distributor.");
        return result;
    }

    // ------------------- DISTRIBUTOR APPROVED BATCHES -------------------
    public List<BatchRecord> getApprovedBatches(String distributorId) {
        List<BatchRecord> batches = batchRecordRepository.findByDistributorIdAndStatus(
                distributorId, "APPROVED");

        return batches.stream()
                .filter(b -> !Boolean.TRUE.equals(b.getBlocked()))
                .filter(b -> {
                    List<Crop> activeCrops = cropRepository.findByBatchId(b.getBatchId())
                            .stream()
                            .filter(c -> !Boolean.TRUE.equals(c.getBlocked()))
                            .toList();
                    return !activeCrops.isEmpty();
                })
                .toList();
    }

    // ------------------- APPROVE BATCH -------------------
    @Transactional
    public BatchRecord approveBatch(String batchId, String distributorId) {

        BatchRecord batch = batchRecordRepository.findById(batchId)
                .orElseThrow(() -> new RuntimeException("Batch not found"));

        batch.setStatus("APPROVED");
        batch.setDistributorId(distributorId);
        batch.setUpdatedAt(LocalDateTime.now());

        List<Crop> crops = cropRepository.findByBatchId(batchId);
        List<Listing> listingsToSave = new ArrayList<>();

        for (Crop crop : crops) {
            double farmerPrice = crop.getPrice() != null ? crop.getPrice() : 0.0;
            double farmerProfit = farmerPrice * 0.10;
            double distributorProfit = farmerPrice * 0.10;
            double finalMarketPrice = farmerPrice + farmerProfit + distributorProfit;

            Listing listing = listingRepository.findByBatchIdAndCropId(batchId, crop.getCropId());
            if (listing == null) {
                listing = new Listing();
                listing.setCreatedAt(LocalDateTime.now());
            }

            listing.setBatchId(batchId);
            listing.setFarmerId(batch.getFarmerId());
            listing.setCropId(crop.getCropId());
            listing.setDistributorId(distributorId);
            listing.setQuantity(parseDoubleSafe(crop.getQuantity()));
            listing.setPrice(finalMarketPrice);
            listing.setFarmerProfit(farmerProfit);
            listing.setDistributorProfit(distributorProfit);
            listing.setCropImageUrl(crop.getCropImageUrl());
            listing.setStatus("ACTIVE");
            listing.setUpdatedAt(LocalDateTime.now());
            
            listingsToSave.add(listing);
        }
        
        listingRepository.saveAll(listingsToSave);
        batchRecordRepository.save(batch);

        // 🔔 NOTIFY FARMER – APPROVAL
        notificationEventService.notifyUser(
                batch.getFarmerId(),
                "FARMER",
                "Batch Approved ✅",
                "Your batch " + batchId + " has been approved and listed in the marketplace.",
                "BATCH_APPROVED",
                batchId);

        return batch;
    }

    private Double parseDoubleSafe(String number) {
        try {
            return Double.parseDouble(number);
        } catch (Exception e) {
            return 0.0;
        }
    }

    // ------------------- REJECT BATCH -------------------
    @Transactional
    public BatchRecord rejectBatch(
            String batchId,
            String distributorId,
            String reason) {

        BatchRecord batch = batchRecordRepository.findById(batchId)
                .orElseThrow(() -> new RuntimeException("Batch not found"));

        batch.setStatus("REJECTED");
        batch.setRejectedBy(distributorId);
        batch.setRejectionReason(reason);
        batch.setBlocked(true);
        batch.setUpdatedAt(LocalDateTime.now());

        batchRecordRepository.save(batch);

        // 🧾 Trace
        traceabilityService.recordTraceAsync(batch, "REJECTED - Reason: " + (reason != null ? reason : "N/A"), distributorId);

        // 🔔 NOTIFY FARMER – REJECTION
        notificationEventService.notifyUser(
                batch.getFarmerId(),
                "FARMER",
                "Batch Rejected ❌",
                "Your batch " + batchId + " was rejected. Reason: "
                        + (reason != null ? reason : "Not specified"),
                "BATCH_REJECTED",
                batchId);

        return batch;
    }

    @Transactional
    public BatchRecord updateStatus(String batchId, String status, String userId) {

        BatchRecord batch = batchRecordRepository.findById(batchId)
                .orElseThrow(() -> new RuntimeException("Batch not found"));

        // 1️⃣ Update batch
        batch.setStatus(status);
        batch.setUpdatedAt(LocalDateTime.now());

        if ("HARVESTED".equalsIgnoreCase(status) && batch.getHarvestDate() == null) {
            batch.setHarvestDate(LocalDate.now());
        }

        // 2️⃣ Update all crops under this batch
        List<Crop> crops = cropRepository.findByBatchId(batchId);
        for (Crop crop : crops) {
            crop.setStatus(status);
            // ✅ Sync each crop to Marketplace listing immediately
            listingService.syncMarketplaceAsync(crop, status);
        }
        cropRepository.saveAll(crops);

        // 3️⃣ Save batch
        batchRecordRepository.save(batch);

        // 4️⃣ Trace
        traceabilityService.recordTraceAsync(batch, status, userId);

        // 🔔 5️⃣ AUTO NOTIFY DISTRIBUTOR WHEN HARVESTED
        if ("HARVESTED".equalsIgnoreCase(status)) {
            String distributorId = batch.getDistributorId();
            if (distributorId != null && !distributorId.isEmpty()) {
                notificationEventService.notifyUser(
                        distributorId,
                        "DISTRIBUTOR",
                        "New Batch Ready for Approval",
                        "Batch " + batch.getBatchId() + " is harvested and waiting for approval",
                        "BATCH_SUBMITTED",
                        batch.getBatchId()
                );
            }
        }

        return batch;
    }

    // ------------------- UPDATE QUALITY GRADE -------------------
    @Transactional
    public BatchRecord updateQualityGrade(String batchId, String grade, Integer confidence, String userId) {
        BatchRecord batch = batchRecordRepository.findById(batchId)
                .orElseThrow(() -> new RuntimeException("Batch not found"));

        // Update each crop's quality grade
        List<Crop> crops = cropRepository.findByBatchId(batchId);
        if (crops.isEmpty()) {
            if (grade != null) {
                try {
                    batch.setAvgQualityScore(
                            confidence != null ? confidence.doubleValue() : batch.getAvgQualityScore());
                } catch (Throwable ignored) {
                }
            }
            batch.setUpdatedAt(LocalDateTime.now());
            batchRecordRepository.save(batch);
            traceabilityService.recordTraceAsync(batch, "QUALITY_UPDATED", userId);
            return batch;
        }

        for (Crop c : crops) {
            c.setQualityGrade(grade);
        }
        cropRepository.saveAll(crops);

        if (confidence != null) {
            try {
                batch.setAvgQualityScore(confidence.doubleValue());
            } catch (Throwable ignored) {
            }
        }
        batch.setUpdatedAt(LocalDateTime.now());
        batchRecordRepository.save(batch);

        traceabilityService.recordTraceAsync(batch, "QUALITY_UPDATED", userId);
        return batch;
    }

    // ------------------- SPLIT BATCH -------------------
    @Transactional
    public BatchRecord splitBatch(String parentBatchId, double splitQuantity, String userId) {

        BatchRecord parent = batchRecordRepository.findById(parentBatchId)
                .orElseThrow(() -> new RuntimeException("Parent batch not found"));

        double parentTotal = parent.getTotalQuantity() != null ? parent.getTotalQuantity() : 0.0;
        if (splitQuantity <= 0 || splitQuantity > parentTotal) {
            throw new RuntimeException("Invalid split quantity");
        }

        List<Crop> parentCrops = cropRepository.findByBatchId(parentBatchId);
        if (parentCrops.isEmpty()) {
            throw new RuntimeException("No crops to split");
        }

        double ratio = splitQuantity / parentTotal;

        BatchRecord child = new BatchRecord();
        child.setBatchId(parent.getBatchId() + "-S" +
                UUID.randomUUID().toString().replace("-", "").substring(0, 3).toUpperCase());
        child.setFarmerId(parent.getFarmerId());
        child.setCropType(parent.getCropType());
        child.setStatus(parent.getStatus());
        child.setTotalQuantity(roundToTwoDecimals(splitQuantity));
        child.setCreatedAt(LocalDateTime.now());
        batchRecordRepository.save(child);

        List<Crop> parentUpdates = new ArrayList<>();
        List<Crop> childCrops = new ArrayList<>();

        for (Crop pc : parentCrops) {

            double parentQty = parseQuantity(pc.getQuantity());
            double childQty = roundToTwoDecimals(parentQty * ratio);
            double remainingQty = roundToTwoDecimals(parentQty - childQty);

            pc.setQuantity(String.valueOf(remainingQty));
            parentUpdates.add(pc);

            if (childQty > 0) {
                Crop childCrop = new Crop();
                childCrop.setBatchId(child.getBatchId());
                childCrop.setFarmerId(parent.getFarmerId());
                childCrop.setCropName(pc.getCropName());
                childCrop.setQuantity(String.valueOf(childQty));
                childCrop.setLocation(pc.getLocation());
                childCrop.setExpectedHarvestDate(pc.getExpectedHarvestDate());
                childCrop.setQualityGrade(pc.getQualityGrade());
                childCrop.setPrice(pc.getPrice());
                childCrops.add(childCrop);
            }
        }

        cropRepository.saveAll(parentUpdates);
        cropRepository.saveAll(childCrops);

        parent.setTotalQuantity(roundToTwoDecimals(parentTotal - splitQuantity));
        parent.setUpdatedAt(LocalDateTime.now());
        batchRecordRepository.save(parent);

        traceabilityService.recordTraceAsync(parent, "SPLIT", userId);
        traceabilityService.recordTraceAsync(child, "CREATED_BY_SPLIT", userId);

        return child;
    }

    // ------------------- MERGE BATCHES -------------------
    @Transactional
    public List<BatchRecord> mergeBatches(String targetBatchId, List<String> sourceBatchIds, String userId) {

        if (sourceBatchIds == null || sourceBatchIds.isEmpty())
            throw new RuntimeException("No source batches provided");

        BatchRecord target = batchRecordRepository.findById(targetBatchId)
                .orElseThrow(() -> new RuntimeException("Target batch not found"));

        List<BatchRecord> sources = sourceBatchIds.stream()
                .filter(id -> !id.equals(targetBatchId))
                .map(id -> batchRecordRepository.findById(id)
                        .orElseThrow(() -> new RuntimeException("Source batch not found: " + id)))
                .collect(Collectors.toList());

        double totalAdded = 0.0;
        List<Crop> cropsToSave = new ArrayList<>();

        for (BatchRecord s : sources) {

            if (!Objects.equals(s.getCropType(), target.getCropType()))
                throw new RuntimeException("Cannot merge batches of different crop types");

            List<Crop> scrops = cropRepository.findByBatchId(s.getBatchId());

            for (Crop c : scrops) {
                c.setBatchId(target.getBatchId());
                cropsToSave.add(c);
                totalAdded += parseQuantity(c.getQuantity());
            }

            s.setBlocked(true);
            s.setStatus("MERGED");
            s.setUpdatedAt(LocalDateTime.now());
            batchRecordRepository.save(s);

            traceabilityService.recordTraceAsync(s, "MERGED_INTO -> " + targetBatchId, userId);
        }

        cropRepository.saveAll(cropsToSave);

        double targetTotal = target.getTotalQuantity() != null ? target.getTotalQuantity() : 0.0;
        target.setTotalQuantity(roundToTwoDecimals(targetTotal + totalAdded));

        target.setStatus("ACTIVE");
        target.setUpdatedAt(LocalDateTime.now());
        batchRecordRepository.save(target);

        traceabilityService.recordTraceAsync(target, "MERGED_FROM_SOURCES", userId);

        return batchRecordRepository.findByFarmerIdAndBlockedFalse(target.getFarmerId());
    }

    public List<BatchTrace> getBatchTrace(String batchId) {
        return traceabilityService.getBatchTrace(batchId);
    }

    private double parseQuantity(String q) {
        if (q == null || q.isEmpty())
            return 0.0;
        try {
            return Double.parseDouble(q);
        } catch (NumberFormatException e) {
            return 0.0;
        }
    }

    private double roundToTwoDecimals(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    private String generateBatchId(String cropType) {
        String prefix = cropType != null && cropType.length() >= 3
                ? cropType.substring(0, 3).toUpperCase()
                : "CRP";
        String date = LocalDate.now().format(java.time.format.DateTimeFormatter.ofPattern("yyMMdd"));
        String random = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        return "FCX-" + prefix + "-" + date + "-" + random;
    }

    public BatchRecord submitForApproval(String batchId, String userId) {
        BatchRecord batch = batchRecordRepository.findById(batchId)
                .orElseThrow(() -> new RuntimeException("Batch not found"));
        batch.setStatus("SUBMITTED_FOR_APPROVAL");
        batch.setUpdatedAt(LocalDateTime.now());
        batchRecordRepository.save(batch);

        traceabilityService.recordTraceAsync(batch, "SUBMITTED_FOR_APPROVAL", userId);
        return batch;
    }
}