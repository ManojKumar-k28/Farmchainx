package com.FarmChainX.backend.Model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Table(name = "delivery_tracking")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DeliveryTracking {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String trackingNumber;

    private Double latitude;
    private Double longitude;
    private String currentStatus;
    private String currentAddress;

    @Column(nullable = false)
    private LocalDateTime lastUpdated;

    @Lob
    private String timelineJson; // JSON representation of the timeline
}
