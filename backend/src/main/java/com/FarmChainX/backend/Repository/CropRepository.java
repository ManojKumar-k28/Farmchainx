package com.FarmChainX.backend.Repository;

import com.FarmChainX.backend.Model.Crop;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CropRepository extends JpaRepository<Crop, Long> {

   // Used for split / merge logic
   List<Crop> findByBatchId(String batchId);
   List<Crop> findByBatchIdIn(java.util.Collection<String> batchIds);

   // Used for farmer crop listing
   List<Crop> findByFarmerId(String farmerId);

   // Only unblocked crops for a farmer
   List<Crop> findByFarmerIdAndBlockedFalse(String farmerId);

   // Only unblocked crops in a batch
   List<Crop> findByBatchIdAndBlockedFalse(String batchId);

   @org.springframework.data.jpa.repository.Modifying
   @org.springframework.data.jpa.repository.Query("UPDATE Crop c SET c.location = :location WHERE c.farmerId = :farmerId")
   @org.springframework.transaction.annotation.Transactional
   void updateLocationByFarmerId(String farmerId, String location);
}