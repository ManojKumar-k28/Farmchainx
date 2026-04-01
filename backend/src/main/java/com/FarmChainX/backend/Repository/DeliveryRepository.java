package com.FarmChainX.backend.Repository;

import com.FarmChainX.backend.Model.DeliveryTracking;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DeliveryRepository extends JpaRepository<DeliveryTracking, Long> {
    Optional<DeliveryTracking> findByTrackingNumber(String trackingNumber);
}
