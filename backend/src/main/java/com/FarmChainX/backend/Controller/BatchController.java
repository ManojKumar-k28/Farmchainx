package com.FarmChainX.backend.Controller;

import com.FarmChainX.backend.Dto.ApiResponse;
import com.FarmChainX.backend.Model.BatchRecord;
import com.FarmChainX.backend.Model.BatchTrace;
import com.FarmChainX.backend.Model.Crop;
import com.FarmChainX.backend.Repository.BatchTraceRepository;
import com.FarmChainX.backend.Repository.CropRepository;
import com.FarmChainX.backend.Service.BatchService;

import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;

@RestController
@RequestMapping({ "/api/v1/batches", "/api/batches" })
public class BatchController {

    private final BatchService batchService;
    private final BatchTraceRepository batchTraceRepository;
    private final CropRepository cropRepository;

    public BatchController(
            BatchService batchService,
            BatchTraceRepository batchTraceRepository,
            CropRepository cropRepository) {
        this.batchService = batchService;
        this.batchTraceRepository = batchTraceRepository;
        this.cropRepository = cropRepository;
    }

    // ------------------- CREATE BATCH -------------------
    @PostMapping
    @CacheEvict(value = "batches", allEntries = true)
    public ResponseEntity<ApiResponse<BatchRecord>> createBatch(@RequestBody BatchRecord batch) {
        BatchRecord saved = batchService.createBatch(batch);
        ApiResponse<BatchRecord> response = ApiResponse.success("Batch created", saved);
        response.addLink("self", "/api/v1/batches/" + saved.getBatchId());
        response.addLink("trace", "/api/v1/batches/" + saved.getBatchId() + "/trace");
        return ResponseEntity.ok(response);
    }

    // ------------------- GET BATCH -------------------
    @GetMapping("/{batchId}")
    public ResponseEntity<ApiResponse<BatchRecord>> getBatch(@PathVariable String batchId) {
        return batchService.getBatch(batchId)
                .map(b -> {
                    ApiResponse<BatchRecord> response = ApiResponse.success(b);
                    response.addLink("self", "/api/v1/batches/" + batchId);
                    response.addLink("crops", "/api/v1/batches/" + batchId + "/crops");
                    response.addLink("trace", "/api/v1/batches/" + batchId + "/trace");
                    if ("PLANTED".equals(b.getStatus()) || "GROWING".equals(b.getStatus())) {
                        response.addLink("update-status", "/api/v1/batches/" + batchId + "/status");
                    }
                    return ResponseEntity.ok(response);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // ------------------- LIST BATCHES (with filtering) -------------------
    @GetMapping
    @Cacheable(value = "batches", key = "{#farmerId, #status, #distributorId}")
    public ResponseEntity<ApiResponse<List<?>>> listBatches(
            @RequestParam(required = false) String farmerId,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String distributorId) {

        System.out.println(
                "🔍 Listing batches - Farmer: " + farmerId + ", Status: " + status + ", Distributor: " + distributorId);

        List<?> data;
        try {
            if (farmerId != null) {
                // Enrich farmer batches so the UI can show crop name/location/price immediately
                data = batchService.getBatchesByFarmer(farmerId)
                        .stream().map(this::enrichBatch).toList();
            } else if ("pending".equalsIgnoreCase(status)) {
                data = batchService.getPendingBatchesForDistributor().stream().map(this::enrichBatch).toList();
            } else if (distributorId != null) {
                data = batchService.getApprovedBatches(distributorId).stream().map(this::enrichBatch).toList();
            } else if (status != null) {
                // General status filter if provided
                data = batchService.getPendingBatchesForDistributor().stream()
                        .filter(b -> status.equalsIgnoreCase(b.getStatus()))
                        .map(this::enrichBatch).toList();
            } else {
                data = Collections.emptyList();
            }
        } catch (Exception e) {
            System.err.println("❌ Error listing batches: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(500).body(ApiResponse.error("Failed to list batches: " + e.getMessage()));
        }

        ApiResponse<List<?>> response = ApiResponse.success(data);
        response.addMetadata("count", data.size());

        return ResponseEntity.ok(response);
    }

    // ------------------- GET BATCHES BY FARMER (Legacy Path Support)
    // -------------------
    @GetMapping("/farmer/{farmerId}")
    public ResponseEntity<ApiResponse<List<?>>> getBatchesByFarmerLegacy(@PathVariable String farmerId) {
        return listBatches(farmerId, null, null);
    }

    // ------------------- CROPS FOR BATCH -------------------
    @GetMapping("/{batchId}/crops")
    public ResponseEntity<ApiResponse<List<Crop>>> getCropsForBatch(@PathVariable String batchId) {
        return ResponseEntity.ok(ApiResponse.success(cropRepository.findByBatchId(batchId)));
    }

    // ------------------- APPROVE BATCH -------------------
    @PutMapping("/{batchId}/approve")
    @CacheEvict(value = { "batches", "traces", "crops" }, allEntries = true)
    public ResponseEntity<ApiResponse<?>> approveBatch(
            @PathVariable String batchId,
            @RequestParam String distributorId) {
        return ResponseEntity
                .ok(ApiResponse.success("Batch approved", batchService.approveBatch(batchId, distributorId)));
    }

    // ------------------- REJECT BATCH -------------------
    @PutMapping("/{batchId}/reject")
    @CacheEvict(value = { "batches", "traces", "crops" }, allEntries = true)
    public ResponseEntity<ApiResponse<?>> rejectBatch(
            @PathVariable String batchId,
            @RequestParam String distributorId,
            @RequestBody Map<String, String> body) {
        String reason = body.get("reason");
        return ResponseEntity
                .ok(ApiResponse.success("Batch rejected", batchService.rejectBatch(batchId, distributorId, reason)));
    }

    // ------------------- UPDATE STATUS -------------------
    @RequestMapping(value = "/{batchId}/status", method = { RequestMethod.PATCH, RequestMethod.PUT })
    @CacheEvict(value = { "batches", "traces", "crops", "marketplaceListings" }, allEntries = true)
    public ResponseEntity<ApiResponse<?>> updateBatchStatus(
            @PathVariable String batchId,
            @RequestBody Map<String, Object> body) {

        String status = (String) body.get("status");
        String userId = body.get("userId") != null ? body.get("userId").toString() : null;

        if ("QUALITY_UPDATED".equalsIgnoreCase(status)) {
            String grade = body.get("qualityGrade") != null ? body.get("qualityGrade").toString() : null;
            Integer confidence = null;
            if (body.get("confidence") != null) {
                try {
                    confidence = Integer.valueOf(body.get("confidence").toString());
                } catch (NumberFormatException ignored) {
                }
            }
            return ResponseEntity.ok(ApiResponse.success("Quality updated",
                    batchService.updateQualityGrade(batchId, grade, confidence, userId)));
        }

        return ResponseEntity
                .ok(ApiResponse.success("Status updated", batchService.updateStatus(batchId, status, userId)));
    }

    @CacheEvict(value = "traces", key = "#batchId")
    @RequestMapping(value = "/{batchId}/evict-trace", method = RequestMethod.DELETE)
    public void evictTraceCache(@PathVariable String batchId) {
    }

    // ------------------- SPLIT BATCH -------------------
    @PostMapping("/{batchId}/split")
    @CacheEvict(value = { "batches", "traces", "crops", "marketplaceListings" }, allEntries = true)
    public ResponseEntity<ApiResponse<BatchRecord>> splitBatch(
            @PathVariable String batchId,
            @RequestBody Map<String, Object> body) {

        double quantity = Double.parseDouble(body.get("quantity").toString());
        String userId = body.get("userId").toString();

        return ResponseEntity.ok(
                ApiResponse.success("Batch split successfully", batchService.splitBatch(batchId, quantity, userId)));
    }

    // ------------------- MERGE BATCHES -------------------
    @PostMapping("/{targetBatchId}/merge")
    @CacheEvict(value = { "batches", "traces", "crops", "marketplaceListings" }, allEntries = true)
    public ResponseEntity<ApiResponse<List<BatchRecord>>> mergeBatch(
            @PathVariable String targetBatchId,
            @RequestBody Map<String, Object> body) {

        List<String> sourceBatchIds = (List<String>) body.get("sourceBatchIds");
        String userId = body.get("userId").toString();

        return ResponseEntity.ok(ApiResponse.success("Batches merged",
                batchService.mergeBatches(targetBatchId, sourceBatchIds, userId)));
    }

    // ------------------- PROCESS DAILY HARVEST -------------------
    @PostMapping("/process-daily-harvest/{farmerId}")
    @CacheEvict(value = { "batches", "traces", "crops", "marketplaceListings" }, allEntries = true)
    public ResponseEntity<ApiResponse<String>> processDailyHarvest(@PathVariable String farmerId) {
        List<BatchRecord> batches = batchService.getBatchesByFarmer(farmerId);
        int updatedCount = 0;
        for (BatchRecord b : batches) {
            if ("READY_FOR_HARVEST".equalsIgnoreCase(b.getStatus()) || "PLANTED".equalsIgnoreCase(b.getStatus())) {
                batchService.updateStatus(b.getBatchId(), "HARVESTED", farmerId);
                updatedCount++;
            }
        }
        return ResponseEntity.ok(ApiResponse.success(updatedCount + " batches processed and harvested."));
    }

    // ------------------- HISTORY -------------------
    @GetMapping("/farmer/{farmerId}/history")
    public ResponseEntity<ApiResponse<List<BatchTrace>>> getFarmerHistory(@PathVariable String farmerId) {
        return ResponseEntity.ok(ApiResponse.success("History fetched successfully",
                batchTraceRepository.findByFarmerIdOrderByTimestampDesc(farmerId)));
    }

    // ------------------- TRACE -------------------
    @GetMapping("/{batchId}/trace")
    @Cacheable(value = "traces", key = "#batchId")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getBatchTrace(@PathVariable String batchId) {
        try {
            System.out.println("🔍 Fetching trace for batch: " + batchId);
            List<BatchTrace> traces = batchTraceRepository.findByBatchIdOrderByTimestampAsc(batchId);

            Optional<BatchRecord> batchOpt = batchService.getBatch(batchId);
            if (batchOpt.isEmpty()) {
                return ResponseEntity.status(404).body(ApiResponse.error("Batch not found: " + batchId));
            }

            BatchRecord batch = batchOpt.get();
            Map<String, Object> response = new HashMap<>();
            response.put("farmerId", batch.getFarmerId());
            response.put("cropType", batch.getCropType());
            response.put("distributorId", batch.getDistributorId());
            response.put("status", batch.getStatus());
            response.put("harvestDate", batch.getHarvestDate());
            response.put("traces", traces);

            // Enrich with crop details if available
            List<Crop> activeCrops = cropRepository.findByBatchId(batchId)
                    .stream()
                    .filter(c -> !Boolean.TRUE.equals(c.getBlocked()))
                    .toList();

            if (!activeCrops.isEmpty()) {
                Crop crop = activeCrops.get(0);
                response.put("cropName", crop.getCropName());
                response.put("variety", crop.getVariety());
                response.put("qualityGrade", crop.getQualityGrade());
                response.put("location", crop.getLocation());
                response.put("imageUrl", crop.getCropImageUrl());
                response.put("aiConfidence", crop.getAiConfidenceScore());
            }

            return ResponseEntity.ok(ApiResponse.success(response));
        } catch (Exception e) {
            System.err.println("❌ Error fetching trace: " + e.getMessage());
            return ResponseEntity.status(500).body(ApiResponse.error("Trace error: " + e.getMessage()));
        }
    }

    // ------------------- HELPER: ENRICH BATCH -------------------
    private Map<String, Object> enrichBatch(BatchRecord batch) {
        Map<String, Object> item = new HashMap<>();
        if (batch == null)
            return item;

        item.put("batchId", batch.getBatchId());
        item.put("cropType", batch.getCropType());
        item.put("totalQuantity", batch.getTotalQuantity());
        item.put("status", batch.getStatus());
        item.put("farmerId", batch.getFarmerId());
        item.put("avgQualityScore", batch.getAvgQualityScore());

        if (batch.getBatchId() != null) {
            List<Crop> activeCrops = cropRepository.findByBatchId(batch.getBatchId())
                    .stream()
                    .filter(c -> !Boolean.TRUE.equals(c.getBlocked()))
                    .toList();

            if (!activeCrops.isEmpty()) {
                Crop crop = activeCrops.get(0);
                item.put("cropImageUrl", crop.getCropImageUrl());
                item.put("location", crop.getLocation());
                item.put("price", crop.getPrice());
            }
        }

        return item;
    }
}