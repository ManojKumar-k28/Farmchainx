package com.FarmChainX.backend.Controller;

import com.FarmChainX.backend.Dto.ApiResponse;
import com.FarmChainX.backend.Model.Order;
import com.FarmChainX.backend.Model.OrderDetailsDTO;
import com.FarmChainX.backend.Service.OrderService;
import com.FarmChainX.backend.enums.OrderStatus;
import com.FarmChainX.backend.enums.PaymentMethod;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/orders")
public class OrderController {

    @Autowired
    private OrderService orderService;

    @PostMapping
    @CacheEvict(value = { "orders", "listings" }, allEntries = true)
    public ResponseEntity<ApiResponse<Order>> placeOrder(
            @RequestParam Long listingId,
            @RequestParam String consumerId,
            @RequestParam Double quantity,
            @RequestParam String deliveryAddress,
            @RequestParam String contactNumber,
            @RequestParam PaymentMethod paymentMethod) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Order placed successfully via " + paymentMethod,
                        orderService.placeOrder(listingId, consumerId, quantity, deliveryAddress, contactNumber,
                                paymentMethod)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<?>> getOrders(
            @RequestParam(required = false) String consumerId,
            @RequestParam(required = false) String distributorId,
            @RequestParam(required = false) String farmerId,
            @RequestParam(defaultValue = "false") boolean full) {

        if (consumerId != null) {
            if (full)
                return ResponseEntity.ok(ApiResponse.success(orderService.getOrdersByConsumerFull(consumerId)));
            return ResponseEntity.ok(ApiResponse.success(orderService.getOrdersByConsumer(consumerId)));
        }
        if (distributorId != null) {
            return ResponseEntity.ok(ApiResponse.success(orderService.getOrdersByDistributorFull(distributorId)));
        }
        if (farmerId != null) {
            return ResponseEntity.ok(ApiResponse.success(orderService.getOrdersByFarmer(farmerId)));
        }
        return ResponseEntity.ok(ApiResponse.success(List.of()));
    }

    @GetMapping("/recent")
    public ResponseEntity<ApiResponse<List<OrderDetailsDTO>>> getRecentOrders(
            @RequestParam String consumerId) {
        return ResponseEntity.ok(ApiResponse.success(orderService.getRecentOrdersByConsumer(consumerId)));
    }

    @PatchMapping("/{orderId}/status")
    @CacheEvict(value = "orders", allEntries = true)
    public ResponseEntity<ApiResponse<Order>> updateOrderStatus(
            @PathVariable Long orderId,
            @RequestParam OrderStatus status,
            @RequestParam String distributorId) {
        return ResponseEntity.ok(ApiResponse.success("Order status updated",
                orderService.updateOrderStatus(orderId, status, distributorId)));
    }

    @PatchMapping("/{orderId}/logistics")
    @CacheEvict(value = "orders", allEntries = true)
    public ResponseEntity<ApiResponse<Order>> updateOrderLogistics(
            @PathVariable Long orderId,
            @RequestParam OrderStatus status,
            @RequestParam String distributorId,
            @RequestParam(required = false) String location) {
        return ResponseEntity.ok(ApiResponse.success("Logistics status updated",
                orderService.updateOrderLogistics(orderId, distributorId, status, location)));
    }

    @PatchMapping("/{orderId}/confirm-payment")
    @CacheEvict(value = "orders", allEntries = true)
    public ResponseEntity<ApiResponse<Order>> confirmPaymentCollected(
            @PathVariable Long orderId,
            @RequestParam String distributorId) {
        return ResponseEntity.ok(ApiResponse.success("Payment collection confirmed",
                orderService.confirmPaymentCollected(orderId, distributorId)));
    }

    @PatchMapping("/{orderId}/delivery-estimate")
    @CacheEvict(value = "orders", allEntries = true)
    public ResponseEntity<ApiResponse<Order>> setExpectedDelivery(
            @PathVariable Long orderId,
            @RequestParam String distributorId,
            @RequestParam String expectedDelivery) {
        return ResponseEntity.ok(ApiResponse.success("Expected delivery set",
                orderService.setExpectedDelivery(orderId, distributorId, LocalDateTime.parse(expectedDelivery))));
    }

    @DeleteMapping("/{orderId}")
    @CacheEvict(value = "orders", allEntries = true)
    public ResponseEntity<ApiResponse<String>> cancelOrder(
            @PathVariable Long orderId,
            @RequestBody Map<String, String> payload) {

        String reason = payload.get("cancelReason");
        if (reason == null || reason.isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.error("Cancel reason required"));
        }

        orderService.cancelOrder(orderId, reason);
        return ResponseEntity.ok(ApiResponse.success("Order cancelled", null));
    }
}