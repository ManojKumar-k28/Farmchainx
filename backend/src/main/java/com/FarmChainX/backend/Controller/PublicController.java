package com.FarmChainX.backend.Controller;

import com.FarmChainX.backend.Dto.ApiResponse;
import com.FarmChainX.backend.Model.BatchRecord;
import com.FarmChainX.backend.Model.Crop;
import com.FarmChainX.backend.Model.User;
import com.FarmChainX.backend.Repository.BatchRecordRepository;
import com.FarmChainX.backend.Repository.CropRepository;
import com.FarmChainX.backend.Repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/v1/public")
@RequiredArgsConstructor
public class PublicController {

    private final CropRepository cropRepository;
    private final BatchRecordRepository batchRecordRepository;
    private final UserRepository userRepository;
    private final com.FarmChainX.backend.Repository.BatchTraceRepository batchTraceRepository;

    @GetMapping("/crops/trace/{batchId}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> traceCrop(@PathVariable String batchId) {
        List<Crop> crops = cropRepository.findByBatchId(batchId);
        if (crops.isEmpty()) {
            return ResponseEntity.status(404).body(ApiResponse.error("Batch not found"));
        }

        Crop crop = crops.get(0);
        Optional<BatchRecord> recordOpt = batchRecordRepository.findById(batchId);
        User farmer = userRepository.findById(crop.getFarmerId()).orElse(null);

        Map<String, Object> data = new HashMap<>();
        data.put("farmerId", farmer != null ? farmer.getName() : crop.getFarmerId());
        data.put("cropType", crop.getCropType());

        String distributorName = "Not Assigned";
        if (recordOpt.isPresent() && recordOpt.get().getDistributorId() != null) {
            User distributor = userRepository.findById(recordOpt.get().getDistributorId()).orElse(null);
            distributorName = (distributor != null) ? distributor.getName() : recordOpt.get().getDistributorId();
        }
        data.put("distributorId", distributorName);

        // Match frontend expected key "traces"
        data.put("traces", batchTraceRepository.findByBatchIdOrderByTimestampAsc(batchId));

        // Additional detailed info
        data.put("cropName", crop.getCropName());
        data.put("variety", crop.getVariety());
        data.put("qualityGrade", crop.getQualityGrade());
        data.put("status", crop.getStatus());
        data.put("location", crop.getLocation());
        data.put("harvestDate", crop.getActualHarvestDate());
        data.put("imageUrl", crop.getCropImageUrl());
        data.put("aiConfidence", crop.getAiConfidenceScore());

        if (farmer != null) {
            data.put("farmerState", farmer.getState());
            data.put("farmerDistrict", farmer.getDistrict());
        }

        return ResponseEntity.ok(ApiResponse.success("Crop details retrieved successfully", data));
    }

    @GetMapping("/test")
    public String test() {
        return "Public API is working";
    }
}
