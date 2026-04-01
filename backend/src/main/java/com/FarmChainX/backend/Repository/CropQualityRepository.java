package com.FarmChainX.backend.Repository;

import com.FarmChainX.backend.Model.CropQuality;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface CropQualityRepository extends JpaRepository<CropQuality, Long> {
    Optional<CropQuality> findByCropId(Long cropId);
    java.util.List<CropQuality> findByCropIdIn(java.util.Collection<Long> cropIds);
}
