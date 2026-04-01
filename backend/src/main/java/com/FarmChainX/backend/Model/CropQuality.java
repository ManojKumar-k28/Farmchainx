package com.FarmChainX.backend.Model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "quality_evaluation")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CropQuality {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // ── Crop Reference ────────────────────────────────────────────────────
    @Column(nullable = false, unique = true)
    private Long cropId;

    // ── Raw Input Scores (0–100) ──────────────────────────────────────────
    private Double freshnessScore; // 0=Wilted, 100=Fresh
    private Double sizeScore; // 0=Non-Uniform, 100=Uniform
    private Double colorAccuracyScore; // Computed from image/category
    private Double moistureLevelScore; // Raw moisture reading
    private Double damageScore; // 0=No Damage, 100=Severe
    private Double pestLevel; // 0=Pest-Free, 100=Heavily Infested
    private Double organicLevel; // 0=Chemical, 100=Fully Organic
    private Double nutritionalValue; // 0=Low, 100=High

    // ── Storage Condition ─────────────────────────────────────────────────
    @Column(length = 50)
    private String storageCondition; // Ambient | Dry | Cold | Deep-Frozen

    // ── Formula Breakdown (written by engine, read by frontend) ───────────
    // These are the weighted component scores (before multipliers)
    private Double moistureOptimalityScore; // Parabolic moisture score (0–100)
    private Double damageAvoidanceScore; // 100 - damageScore
    private Double pestAvoidanceScore; // 100 - pestLevel
    private Double storageMultiplier; // 1.00 – 1.05
    private Double penaltyFactor; // 0.65 – 1.00
    private Double weightedBaseScore; // Score before multipliers

    // ── Final Outcome ─────────────────────────────────────────────────────
    @Column(nullable = false)
    private Double finalQualityScore; // 0–100, 2 decimal places

    @Column(nullable = false, length = 50)
    private String qualityGrade; // Grade A+ | Grade A | Grade B | Grade C | Grade D

    @Column(length = 1000)
    private String recommendation; // Actionable farmer advice

    // ── Audit ─────────────────────────────────────────────────────────────
    private LocalDateTime evaluatedAt;
}
