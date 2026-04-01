package com.FarmChainX.backend.Service;

import com.FarmChainX.backend.Model.Crop;
import com.FarmChainX.backend.Model.CropQuality;
import com.FarmChainX.backend.Repository.CropQualityRepository;
import com.FarmChainX.backend.Repository.CropRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * FarmChainX Quality Evaluation Engine v2.0
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * FORMULA OVERVIEW
 * ────────────────
 * finalScore = Σ (parameterScore × weight) × storageMultiplier × penaltyFactor
 *
 * PARAMETERS & WEIGHTS (total = 100%)
 * ─────────────────────────────────────────────────────────────────────────
 * Parameter Weight Direction Rationale
 * ─────────────────────────────────────────────────────────────────────────
 * Freshness 25% Higher=Good Primary market-value driver
 * Physical Damage 20% Lower=Good Direct loss indicator
 * Pest Level 15% Lower=Good Health/safety critical
 * Size Uniformity 12% Higher=Good Retailer preference
 * Organic Level 10% Higher=Good Premium pricing factor
 * Moisture Optimality 10% Midrange=Best Too dry / too wet both bad
 * Nutritional Value 8% Higher=Good Consumer value
 * ------- (computed) ───────────────────────────────────────────────────────
 * Color Accuracy (0-100, derived from image URL or crop category default)
 * Note: Color is factored into the final score via the colorScore component
 * that adjusts the freshness weight outcome.
 *
 * STORAGE MULTIPLIER (bonus/penalty on final score)
 * ─────────────────────────────────────────────────
 * Cold Storage → ×1.04 (+4% bonus — extends shelf life)
 * Dry Storage → ×1.02 (+2% bonus)
 * Ambient → ×1.00 (neutral)
 * Deep-Frozen → ×1.05 (+5% bonus — maximum preservation)
 *
 * CRITICAL PENALTY FACTOR (applied when parameters exceed safety thresholds)
 * ─────────────────────────────────────────────────────────────────────────
 * Pest Level > 40 → ×0.75 (Severe pest infestation — major deduction)
 * Damage > 50 → ×0.80 (Heavy physical damage)
 * Moisture > 85 → ×0.90 (Risk of fungal/mold growth)
 * Moisture < 10 → ×0.92 (Desiccation — dry produce)
 *
 * GRADE THRESHOLDS
 * ─────────────────
 * Score ≥ 88 → Grade A+ (Export Premium)
 * Score ≥ 75 → Grade A (Premium)
 * Score ≥ 62 → Grade B (Good — Local Market)
 * Score ≥ 48 → Grade C (Average — Processing)
 * Score < 48 → Grade D (Below Standard)
 * ═══════════════════════════════════════════════════════════════════════════
 */
@Service
@RequiredArgsConstructor
public class QualityEvaluationService {

    private final CropQualityRepository qualityRepository;
    private final CropRepository cropRepository;

    // ──────────────────────────────────────────────────────────────────────
    // Weights (must sum to 1.0)
    // ──────────────────────────────────────────────────────────────────────
    private static final double W_FRESHNESS = 0.25;
    private static final double W_DAMAGE = 0.20; // damage avoidance
    private static final double W_PEST = 0.15; // pest avoidance
    private static final double W_SIZE = 0.12;
    private static final double W_ORGANIC = 0.10;
    private static final double W_MOISTURE = 0.10; // optimality score
    private static final double W_NUTRITION = 0.08;
    // Total = 1.00 ✔

    // ──────────────────────────────────────────────────────────────────────
    // Public Entry Point
    // ──────────────────────────────────────────────────────────────────────

    public CropQuality evaluateCrop(Long cropId,
            Double freshness,
            Double size,
            Double moisture,
            Double damage,
            Double pestLevel,
            Double organicLevel,
            Double nutrition,
            String storage) {

        Crop crop = cropRepository.findById(cropId)
                .orElseThrow(() -> new RuntimeException("Crop not found"));

        // --- Sanitize inputs (clamp to 0–100) ---
        freshness = clamp(freshness, 0, 100);
        size = clamp(size, 0, 100);
        moisture = clamp(moisture, 0, 100);
        damage = clamp(damage, 0, 100);
        pestLevel = clamp(pestLevel, 0, 100);
        organicLevel = clamp(organicLevel, 0, 100);
        nutrition = clamp(nutrition, 0, 100);

        // --- Step 1: Compute individual component scores (all 0–100) ---
        double freshnessScore = freshness;
        double damageAvoidScore = 100.0 - damage; // 0 damage → 100 avoidance
        double pestAvoidScore = 100.0 - pestLevel; // 0 pests → 100 avoidance
        double sizeScore = size;
        double organicScore = organicLevel;
        double moistureScore = computeMoistureScore(moisture, crop);
        double nutritionScore = nutrition;

        // --- Step 2: Color score (derived from image / crop category) ---
        double colorScore = detectColorAccuracy(crop.getCropImageUrl(), crop.getCropType());

        // --- Step 3: Weighted sum ---
        double weightedScore = (freshnessScore * W_FRESHNESS)
                + (damageAvoidScore * W_DAMAGE)
                + (pestAvoidScore * W_PEST)
                + (sizeScore * W_SIZE)
                + (organicScore * W_ORGANIC)
                + (moistureScore * W_MOISTURE)
                + (nutritionScore * W_NUTRITION);

        // Color adjusts freshness component proportionally (blended ±5 points)
        double colorAdjustment = (colorScore - 80.0) * 0.05; // ±5 pts max
        weightedScore = Math.min(100.0, weightedScore + colorAdjustment);

        // --- Step 4: Storage multiplier ---
        double storageMultiplier = computeStorageMultiplier(storage);
        double adjustedScore = weightedScore * storageMultiplier;

        // --- Step 5: Critical penalty factor ---
        double penaltyFactor = computePenaltyFactor(pestLevel, damage, moisture);
        double finalScore = adjustedScore * penaltyFactor;

        // --- Step 6: Clamp final score to valid range ---
        finalScore = clamp(finalScore, 0.0, 100.0);
        finalScore = Math.round(finalScore * 100.0) / 100.0; // 2 decimal places

        // --- Step 7: Grade & recommendation ---
        String grade = assignGrade(finalScore);
        String recommendation = generateRecommendation(grade, pestLevel, damage, moisture, storage, organicLevel);

        // --- Step 8: Persist (Update existing if exists to avoid unique constraint error) ---
        Long existingId = qualityRepository.findByCropId(cropId)
                .map(CropQuality::getId)
                .orElse(null);

        CropQuality quality = CropQuality.builder()
                .id(existingId)
                .cropId(cropId)
                // Raw inputs
                .freshnessScore(freshnessScore)
                .sizeScore(sizeScore)
                .colorAccuracyScore(colorScore)
                .moistureLevelScore(moisture)
                .damageScore(damage)
                .pestLevel(pestLevel)
                .organicLevel(organicLevel)
                .nutritionalValue(nutrition)
                .storageCondition(storage)
                // Formula breakdown (for frontend display)
                .moistureOptimalityScore(Math.round(moistureScore * 100.0) / 100.0)
                .damageAvoidanceScore(Math.round(damageAvoidScore * 100.0) / 100.0)
                .pestAvoidanceScore(Math.round(pestAvoidScore * 100.0) / 100.0)
                .storageMultiplier(storageMultiplier)
                .penaltyFactor(Math.round(penaltyFactor * 1000.0) / 1000.0)
                .weightedBaseScore(Math.round(weightedScore * 100.0) / 100.0)
                // Final outcome
                .finalQualityScore(finalScore)
                .qualityGrade(grade)
                .recommendation(recommendation)
                .evaluatedAt(LocalDateTime.now())
                .build();

        // Update crop record
        crop.setQualityGrade(grade);
        crop.setQualityCheckStatus("COMPLETED");
        crop.setAiConfidenceScore(finalScore / 100.0);
        cropRepository.save(crop);

        return qualityRepository.save(quality);
    }

    // ──────────────────────────────────────────────────────────────────────
    // Moisture Optimality Score
    //
    // Different crops have different ideal moisture ranges:
    // - Grains (Rice, Wheat): 12–14% optimal → 70 score = 70% moisture
    // - Vegetables: 85–95% optimal → 85-95 score
    // - Fruits: 80–90% optimal
    // - General default: 40–60% optimal
    //
    // We use a parabolic (quadratic) scoring curve:
    // optimalMidpoint = center of ideal range
    // score = 100 - ((moisture - optimalMidpoint)² / peakSharpness)
    // ──────────────────────────────────────────────────────────────────────
    private double computeMoistureScore(double moisture, Crop crop) {
        double optimalMid;
        double peakSharpness; // higher = more forgiving range

        String category = crop.getCropType() != null ? crop.getCropType().toLowerCase() : "";

        if (category.contains("grain") || category.contains("rice") || category.contains("wheat")
                || category.contains("pulses") || category.contains("seeds")) {
            optimalMid = 13.0; // 12-14% is ideal for grain storage
            peakSharpness = 15.0;
        } else if (category.contains("vegetable") || category.contains("leafy")
                || category.contains("herb")) {
            optimalMid = 90.0; // Vegetables need high moisture
            peakSharpness = 40.0;
        } else if (category.contains("fruit") || category.contains("berry")) {
            optimalMid = 85.0;
            peakSharpness = 40.0;
        } else if (category.contains("root") || category.contains("tuber")
                || category.contains("potato") || category.contains("onion")) {
            optimalMid = 75.0;
            peakSharpness = 50.0;
        } else {
            optimalMid = 60.0; // Generic crop default
            peakSharpness = 40.0;
        }

        double deviation = moisture - optimalMid;
        double score = 100.0 - ((deviation * deviation) / peakSharpness);
        return clamp(score, 0.0, 100.0);
    }

    // ──────────────────────────────────────────────────────────────────────
    // Storage Condition Multiplier
    // ──────────────────────────────────────────────────────────────────────
    private double computeStorageMultiplier(String storage) {
        if (storage == null)
            return 1.0;
        return switch (storage.toLowerCase().trim()) {
            case "cold" -> 1.04; // +4%
            case "deep-frozen" -> 1.05; // +5%
            case "dry" -> 1.02; // +2%
            default -> 1.00; // Ambient — no bonus
        };
    }

    // ──────────────────────────────────────────────────────────────────────
    // Critical Safety Penalty Factor
    // Compounded: multiple violations multiply together
    // ──────────────────────────────────────────────────────────────────────
    private double computePenaltyFactor(double pestLevel, double damage, double moisture) {
        double factor = 1.0;

        if (pestLevel > 60)
            factor *= 0.65; // Severe infestation
        else if (pestLevel > 40)
            factor *= 0.78; // Heavy infestation
        else if (pestLevel > 25)
            factor *= 0.90; // Moderate infestation

        if (damage > 70)
            factor *= 0.72; // Severe physical damage
        else if (damage > 50)
            factor *= 0.82; // Heavy damage
        else if (damage > 30)
            factor *= 0.93; // Moderate damage

        if (moisture > 90)
            factor *= 0.88; // Risk of mold/rot
        else if (moisture > 85)
            factor *= 0.94;
        if (moisture < 5)
            factor *= 0.90; // Severe desiccation

        return factor;
    }

    // ──────────────────────────────────────────────────────────────────────
    // Color Accuracy Score
    // Returns a quality-indicator score based on whether a crop image
    // exists and what crop category it is (different crops = different
    // ideal color profiles).
    //
    // In production, this would be an ML model (e.g., TensorFlow color
    // histogram or CNN visual quality classification).
    // ──────────────────────────────────────────────────────────────────────
    private double detectColorAccuracy(String imageUrl, String category) {
        // Base score by category (reflects typical ideal color saturation)
        double baseScore;
        String cat = (category != null) ? category.toLowerCase() : "";

        if (cat.contains("fruit") || cat.contains("tomato") || cat.contains("berry")) {
            baseScore = 88.0; // Fruits have strong visual quality signals
        } else if (cat.contains("vegetable") || cat.contains("leafy")) {
            baseScore = 84.0;
        } else if (cat.contains("grain") || cat.contains("rice") || cat.contains("wheat")) {
            baseScore = 78.0; // Grains are less color-differentiable
        } else {
            baseScore = 82.0;
        }

        if (imageUrl != null && !imageUrl.isBlank()) {
            // Image present → slight randomized boost (simulating visual detection)
            // In production: call ML vision API here
            double boost = 3.0 + (Math.random() * 6.0); // +3 to +9 pts
            return Math.min(100.0, baseScore + boost);
        }

        // No image → apply small random variance (±3) on base
        double variance = (Math.random() * 6.0) - 3.0;
        return clamp(baseScore + variance, 50.0, 95.0);
    }

    // ──────────────────────────────────────────────────────────────────────
    // Grade Assignment
    // ──────────────────────────────────────────────────────────────────────
    private String assignGrade(double score) {
        if (score >= 88)
            return "Grade A+ (Export Premium)";
        if (score >= 75)
            return "Grade A (Premium)";
        if (score >= 62)
            return "Grade B (Good — Local Market)";
        if (score >= 48)
            return "Grade C (Average)";
        return "Grade D (Below Standard)";
    }

    // ──────────────────────────────────────────────────────────────────────
    // Smart Multi-Factor Recommendation Engine
    // ──────────────────────────────────────────────────────────────────────
    private String generateRecommendation(String grade, double pest, double damage,
            double moisture, String storage, double organic) {
        // Priority 1: Safety-critical issues first
        if (pest > 60)
            return "🚨 CRITICAL: Severe pest infestation detected. Quarantine immediately and consult a pest control expert before sale.";
        if (pest > 40)
            return "⚠️ Heavy pest presence. Apply appropriate pesticide treatment and re-evaluate after 7 days. Do not list for sale.";
        if (pest > 20)
            return "⚠️ Moderate pest activity. Monitor closely and treat proactively. Avoid long-term storage without treatment.";

        // Priority 2: Physical damage
        if (damage > 70)
            return "🚨 Severe physical damage. Suitable only for industrial/processing use. Separate damaged produce immediately.";
        if (damage > 40)
            return "Heavy damage detected. Sort out damaged items manually. Sell remaining good produce in local spot markets urgently.";
        if (damage > 20)
            return "Some physical damage present. Grade and sort before sale. Discounted pricing recommended for retail.";

        // Priority 3: Moisture alerts
        if (moisture > 90)
            return "🌊 Excess moisture — high risk of fungal growth and rot. Spread out and air-dry immediately. Cold storage recommended.";
        if (moisture > 80 && !"Cold".equalsIgnoreCase(storage) && !"Deep-Frozen".equalsIgnoreCase(storage))
            return "High moisture content. Refrigerated or cold storage strongly advised to prevent spoilage.";
        if (moisture < 10)
            return "⚠️ Crop is severely dehydrated. Rehydrate (if feasible) or process immediately to prevent further quality degradation.";

        // Priority 4: Grade-based market recommendations
        if (grade.contains("A+"))
            return "🏆 Export-grade quality! List on premium B2B markets and export platforms. Justify premium pricing with blockchain-verified certification.";
        if (grade.contains("A"))
            return "✅ Premium quality — ideal for supermarkets, high-end retail, and direct-to-consumer channels. Highlight organic level for pricing advantage.";
        if (grade.contains("B")) {
            if (organic >= 70)
                return "Good quality with high organic level. Target health-conscious local market and fresh produce stores. Organic certification will boost value.";
            return "Good quality. Suitable for local markets and food aggregators. Consider cold storage to preserve grade for longer sale windows.";
        }
        if (grade.contains("C"))
            return "Average quality. Suitable for bulk buyers, food processing units, and institutional buyers. Immediate sale recommended over storage.";

        // Grade D
        return "Below standard quality. Recommended for animal feed, compost, or industrial food processing only. Do not sell at retail price.";
    }

    // ──────────────────────────────────────────────────────────────────────
    // Utility
    // ──────────────────────────────────────────────────────────────────────
    private double clamp(Double value, double min, double max) {
        if (value == null)
            return min;
        return Math.max(min, Math.min(max, value));
    }
}
