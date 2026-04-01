package com.FarmChainX.backend.Model;

import com.FarmChainX.backend.enums.*;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Entity
@Table(name = "orders")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Order {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    private Long orderId;

    @Column(name = "tracking_number", unique = true)
    private String trackingNumber;

    @Column(name = "listing_id")
    private Long listingId;

    @Column(name = "batch_id")
    private String batchId;

    @Column(name = "consumer_id")
    private String consumerId;

    @Column(name = "distributor_id")
    private String distributorId;

    @Column(name = "quantity")
    private Double quantity;

    @Column(name = "price_per_kg")
    private Double pricePerKg;

    @Column(name = "total_amount")
    private Double totalAmount;

    @Builder.Default
    @Column(name = "farmer_profit")
    private Double farmerProfit = 0.0;

    @Builder.Default
    @Column(name = "distributor_profit")
    private Double distributorProfit = 0.0;

    @JsonProperty("expected_delivery")
    @Column(name = "expected_delivery")
    private LocalDateTime expectedDelivery;

    @Enumerated(EnumType.STRING)
    @Column(name = "status")
    private OrderStatus status;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "delivery_address")
    private String deliveryAddress;

    @Column(name = "contact_number")
    private String contactNumber;

    @Column(name = "cancel_reason")
    private String cancelReason;

    @Column(name = "cancelled_at")
    private LocalDateTime cancelledAt;

    @Column(name = "warehouse_at")
    private LocalDateTime warehouseAt;

    @Column(name = "in_transit_at")
    private LocalDateTime inTransitAt;

    @Column(name = "delivered_at")
    private LocalDateTime deliveredAt;

    @Column(name = "warehouse_location")
    private String warehouseLocation;

    @Column(name = "transit_location")
    private String transitLocation;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method")
    private PaymentMethod paymentMethod;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status")
    private PaymentStatus paymentStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "distributor_status")
    private DistributorStatus distributorStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "farmer_payment_status")
    private FarmerPaymentStatus farmerPaymentStatus;
}