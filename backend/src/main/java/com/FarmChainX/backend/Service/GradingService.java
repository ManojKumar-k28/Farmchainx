package com.FarmChainX.backend.Service;

import com.FarmChainX.backend.Model.Crop;
import com.FarmChainX.backend.Repository.CropRepository;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.Map;

@Service
public class GradingService {

    private final AIService aiService;
    private final CropRepository cropRepository;

    public GradingService(AIService aiService, CropRepository cropRepository) {
        this.aiService = aiService;
        this.cropRepository = cropRepository;
    }

    @Async
    public void autoGradeAsync(Long cropId) {
        try {
            Crop crop = cropRepository.findById(cropId).orElse(null);
            if (crop == null) return;

            Map<String, Object> gradingResult = aiService.getGradeForCrop(crop);
            if (gradingResult != null) {
                crop.setQualityGrade((String) gradingResult.get("quality_grade"));
                Object score = gradingResult.get("confidence_score");
                if (score instanceof Number) {
                    crop.setAiConfidenceScore(((Number) score).doubleValue());
                }
                crop.setQualityCheckStatus("COMPLETED");
                String trace = (crop.getTraceLog() == null) ? "" : crop.getTraceLog();
                crop.setTraceLog(trace + "\n[AI Analysis]: " + gradingResult.get("analysis"));
                cropRepository.save(crop);
            }
        } catch (Exception e) {
            System.err.println("Async AI Grading failed: " + e.getMessage());
        }
    }
}
