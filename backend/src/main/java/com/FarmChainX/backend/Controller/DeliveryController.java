package com.FarmChainX.backend.Controller;

import com.FarmChainX.backend.Dto.ApiResponse;
import com.FarmChainX.backend.Model.DeliveryTracking;
import com.FarmChainX.backend.Repository.DeliveryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/v1/public/tracking")
@RequiredArgsConstructor
public class DeliveryController {

    private final DeliveryRepository deliveryRepository;

    @GetMapping("/{trackingNumber}")
    public ResponseEntity<ApiResponse<DeliveryTracking>> getTracking(@PathVariable String trackingNumber) {
        return deliveryRepository.findByTrackingNumber(trackingNumber)
                .map(t -> ResponseEntity.ok(ApiResponse.success("Tracking info fetched", t)))
                .orElse(ResponseEntity.status(404).body(ApiResponse.error("Tracking ID not found")));
    }

    // Endpoint for delivery partner to update GPS (would be protected in real app)
    @PostMapping("/{trackingNumber}/update")
    public ResponseEntity<ApiResponse<DeliveryTracking>> updateTracking(
            @PathVariable String trackingNumber,
            @RequestBody DeliveryTracking update) {
        DeliveryTracking tracking = deliveryRepository.findByTrackingNumber(trackingNumber)
                .orElse(DeliveryTracking.builder().trackingNumber(trackingNumber).build());

        tracking.setLatitude(update.getLatitude());
        tracking.setLongitude(update.getLongitude());
        tracking.setCurrentStatus(update.getCurrentStatus());
        tracking.setCurrentAddress(update.getCurrentAddress());
        tracking.setLastUpdated(LocalDateTime.now());

        // Append to timeline normally done in service with proper JSON handling

        return ResponseEntity.ok(ApiResponse.success("Updated", deliveryRepository.save(tracking)));
    }
}
