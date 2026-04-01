package com.FarmChainX.backend.Service;

import com.FarmChainX.backend.Model.*;
import com.FarmChainX.backend.Repository.*;
import com.FarmChainX.backend.enums.*;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class OrderService {
    @Autowired
    private ListingRepository listingRepository;
    @Autowired
    private OrderRepository orderRepository;
    @Autowired
    private CropRepository cropRepository;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private WalletTransactionRepository walletTransactionRepository;
    @Autowired
    private NotificationEventService notificationEventService;
    @Autowired
    private BatchService batchService;

    @Transactional
    public Order placeOrder(Long listingId, String consumerId,
            Double requestedQty, String deliveryAddress,
            String contactNumber, PaymentMethod paymentMethod) {

        // ✅ IDEMPOTENCY CHECK (Optimized for 2s response - DB level check)
        LocalDateTime since = LocalDateTime.now().minusMinutes(2);
        boolean duplicate = orderRepository.existsDuplicateOrder(
                consumerId, listingId, requestedQty, since, OrderStatus.CANCELLED);
                               
        if (duplicate) {
            throw new RuntimeException("Duplicate order detected. Please wait a moment or check your order history.");
        }

        validatePlaceOrderInput(listingId, consumerId, requestedQty, deliveryAddress, contactNumber);

        Listing listing = listingRepository.findById(listingId)
                .orElseThrow(() -> new RuntimeException("Listing not found"));

        if (listing.getQuantity() == null) {
            throw new RuntimeException("Listing quantity is not specified.");
        }
        if (listing.getQuantity() < requestedQty) {
            throw new RuntimeException("Insufficient quantity. Available: " + listing.getQuantity() + " kg");
        }
        if (listing.getPrice() == null) {
            throw new RuntimeException("Listing price is not specified.");
        }

        listing.setQuantity(listing.getQuantity() - requestedQty);
        listingRepository.save(listing);

        double basePrice = listing.getPrice();
        double total = basePrice * requestedQty;

        Order order = new Order();
        order.setListingId(listingId);
        order.setBatchId(listing.getBatchId());
        order.setConsumerId(consumerId);
        order.setDistributorId(listing.getDistributorId());
        order.setQuantity(requestedQty);
        order.setPricePerKg(basePrice);
        order.setTotalAmount(total);
        order.setDeliveryAddress(deliveryAddress);
        order.setContactNumber(contactNumber);
        order.setPaymentMethod(paymentMethod);
        order.setFarmerProfit(listing.getFarmerProfit() != null ? listing.getFarmerProfit() * requestedQty : 0.0);
        order.setDistributorProfit(listing.getDistributorProfit() != null ? listing.getDistributorProfit() * requestedQty : 0.0);
        order.setCreatedAt(LocalDateTime.now());
        order.setUpdatedAt(LocalDateTime.now());

        String code = consumerId != null && consumerId.length() > 4 ? consumerId.substring(consumerId.length() - 4) : "USER";
        order.setTrackingNumber("TRK-" + code + "-" + System.currentTimeMillis());

        if (paymentMethod == PaymentMethod.UPI) {
            order.setStatus(OrderStatus.PAID);
            order.setPaymentStatus(PaymentStatus.PAID);
            order.setFarmerPaymentStatus(FarmerPaymentStatus.TRANSFERRED);
        } else {
            order.setStatus(OrderStatus.PENDING_PAYMENT);
            order.setPaymentStatus(PaymentStatus.PENDING);
            order.setFarmerPaymentStatus(FarmerPaymentStatus.NOT_TRANSFERRED);
        }
        order.setDistributorStatus(DistributorStatus.PENDING_APPROVAL);

        Order savedOrder = orderRepository.saveAndFlush(order);

        // ✅ ASYNC POST-PROCESSING (3s Response Optimization)
        java.util.concurrent.CompletableFuture.runAsync(() -> {
            try {
                // 1. Sync Crop Qty
                cropRepository.findById(listing.getCropId()).ifPresent(crop -> {
                    double currentCropQty = Double.parseDouble(crop.getQuantity());
                    crop.setQuantity(String.valueOf(Math.max(0, currentCropQty - requestedQty)));
                    cropRepository.save(crop);
                });

                // 2. Fund Transfer (Internal)
                if (paymentMethod == PaymentMethod.UPI && listing.getFarmerId() != null) {
                    transferFundsToFarmer(listing.getFarmerId(), total, savedOrder.getOrderId());
                }

                // 3. Global Notifications
                String msg = String.format("Order #%d Received via %s", savedOrder.getOrderId(), paymentMethod);
                if (savedOrder.getDistributorId() != null) {
                    notificationEventService.notifyUser(savedOrder.getDistributorId(), "DISTRIBUTOR", "New Order 🛒", msg, "NEW_ORDER", String.valueOf(savedOrder.getOrderId()));
                }
                if (savedOrder.getConsumerId() != null) {
                    notificationEventService.notifyUser(savedOrder.getConsumerId(), "BUYER", "Order Confirmed!", "Your order #" + savedOrder.getOrderId() + " is confirmed.", "ORDER_PLACED", String.valueOf(savedOrder.getOrderId()));
                }

                // 4. Heavy Sync/Batch Status
                if (listing.getQuantity() <= 0) {
                    batchService.updateStatus(savedOrder.getBatchId(), "SOLD_OUT", "SYSTEM_AUTO");
                }
            } catch (Exception e) {
                System.err.println("Post-order background processing failed: " + e.getMessage());
            }
        });

        return savedOrder;
    }

    private void transferFundsToFarmer(String farmerId, double amount, Long orderId) {
        User farmer = userRepository.findById(farmerId)
                .orElseThrow(() -> new RuntimeException("Farmer not found: " + farmerId));
        farmer.setBalance((farmer.getBalance() == null ? 0 : farmer.getBalance()) + amount);
        userRepository.save(farmer);

        WalletTransaction tx = WalletTransaction.builder()
                .userId(farmerId)
                .amount(amount)
                .type("CREDIT")
                .orderId(orderId.toString())
                .remarks("Payment for Order #" + orderId)
                .timestamp(LocalDateTime.now())
                .build();
        walletTransactionRepository.save(tx);
    }

    @Transactional
    public void withdrawFunds(String userId, Double amount) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found"));
        if (amount == null || amount <= 0)
            throw new RuntimeException("Invalid withdrawal amount");
        if ((user.getBalance() == null ? 0 : user.getBalance()) < amount)
            throw new RuntimeException("Insufficient balance");

        user.setBalance(user.getBalance() - amount);
        userRepository.save(user);

        WalletTransaction tx = WalletTransaction.builder()
                .userId(userId)
                .amount(amount)
                .type("DEBIT")
                .remarks("Withdrawal from wallet")
                .timestamp(LocalDateTime.now())
                .build();
        walletTransactionRepository.save(tx);
    }

    @Transactional
    public Order updateOrderLogistics(Long orderId, String distributorId, OrderStatus status, String location) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (order.getDistributorId() != null && !Objects.equals(order.getDistributorId(), distributorId))
            throw new RuntimeException("Unauthorized distributor");

        if (order.getDistributorId() == null) {
            order.setDistributorId(distributorId);
        }

        order.setStatus(status);
        order.setUpdatedAt(LocalDateTime.now());

        if (status == OrderStatus.WAITING_FOR_WAREHOUSE) {
            order.setDistributorStatus(DistributorStatus.WAITING_FOR_WAREHOUSE);
        } else if (status == OrderStatus.ARRIVED_AT_WAREHOUSE) {
            order.setDistributorStatus(DistributorStatus.ARRIVED_AT_WAREHOUSE);
            order.setWarehouseLocation(location);
            order.setWarehouseAt(LocalDateTime.now());
        } else if (status == OrderStatus.IN_TRANSMISSION) {
            order.setDistributorStatus(DistributorStatus.IN_TRANSMISSION);
            order.setTransitLocation(location);
            order.setInTransitAt(LocalDateTime.now());
        } else if (status == OrderStatus.SHIPPED) {
            order.setDistributorStatus(DistributorStatus.SHIPPED);
            order.setInTransitAt(LocalDateTime.now());
        } else if (status == OrderStatus.DELIVERED) {
            order.setDistributorStatus(DistributorStatus.DELIVERED);
            order.setDeliveredAt(LocalDateTime.now());
            if (order.getPaymentMethod() == PaymentMethod.UPI) {
                order.setStatus(OrderStatus.COMPLETED);
            }
        } else if (status == OrderStatus.CONFIRMED || status == OrderStatus.PLACED) {
            // Approval steps
            order.setDistributorStatus(DistributorStatus.WAITING_FOR_WAREHOUSE);
        }

        Order updatedOrder = orderRepository.save(order);

        notificationEventService.notifyUser(
                updatedOrder.getConsumerId(),
                "BUYER",
                "Order Update 📦",
                "Your order #" + updatedOrder.getOrderId() + " status is: " + status.name() + (location != null ? " at " + location : ""),
                "ORDER_STATUS_UPDATE",
                String.valueOf(updatedOrder.getOrderId()));

        return updatedOrder;
    }

    @Transactional
    public Order updateOrderStatus(Long orderId, OrderStatus status, String distributorId) {
        return updateOrderLogistics(orderId, distributorId, status, null);
    }

    @Transactional
    public Order confirmPaymentCollected(Long orderId, String distributorId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (!Objects.equals(order.getDistributorId(), distributorId))
            throw new RuntimeException("Unauthorized distributor");

        if (order.getPaymentMethod() != PaymentMethod.COD)
            throw new RuntimeException("Payment collection only for COD orders");

        if (order.getStatus() != OrderStatus.DELIVERED)
            throw new RuntimeException("Order must be DELIVERED before payment collection");

        order.setPaymentStatus(PaymentStatus.COLLECTED);
        order.setStatus(OrderStatus.PAYMENT_COLLECTED);
        order.setUpdatedAt(LocalDateTime.now());

        // Transfer funds to Farmer now
        Listing listing = listingRepository.findById(order.getListingId())
                .orElseThrow(() -> new RuntimeException("Listing info lost"));

        transferFundsToFarmer(listing.getFarmerId(), order.getTotalAmount(), order.getOrderId());
        order.setFarmerPaymentStatus(FarmerPaymentStatus.TRANSFERRED);
        order.setStatus(OrderStatus.COMPLETED);

        Order savedOrder = orderRepository.save(order);

        notificationEventService.notifyUser(
                savedOrder.getConsumerId(),
                "BUYER",
                "Payment Confirmed ✅",
                "Payment for order #" + savedOrder.getOrderId() + " has been collected.",
                "PAYMENT_COLLECTED",
                String.valueOf(savedOrder.getOrderId()));

        return savedOrder;
    }


    @Transactional
    public void cancelOrder(Long orderId, String reason) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));

        if (order.getStatus() == OrderStatus.DELIVERED || order.getStatus() == OrderStatus.COMPLETED)
            throw new RuntimeException("Completed or Delivered orders cannot be cancelled");

        restoreListingQuantity(order);

        order.setStatus(OrderStatus.CANCELLED);
        order.setCancelReason(reason);
        order.setCancelledAt(LocalDateTime.now());
        order.setUpdatedAt(LocalDateTime.now());

        orderRepository.save(order);

        notificationEventService.notifyUser(
                order.getDistributorId(),
                "DISTRIBUTOR",
                "Order Cancelled ❌",
                "Order #" + order.getOrderId() + " was cancelled. Reason: " + reason,
                "ORDER_CANCELLED",
                String.valueOf(order.getOrderId()));
    }

    private void restoreListingQuantity(Order order) {
        listingRepository.findById(order.getListingId()).ifPresent(listing -> {
            listing.setQuantity(listing.getQuantity() + order.getQuantity());
            listingRepository.save(listing);
        });
    }

    private void validatePlaceOrderInput(Long listingId, String consumerId, Double requestedQty,
            String deliveryAddress, String contactNumber) {
        if (listingId == null || consumerId == null || requestedQty == null || requestedQty <= 0
                || deliveryAddress == null || contactNumber == null)
            throw new RuntimeException("All order details are required");
    }

    public List<OrderDetailsDTO> getOrdersByConsumerFull(String consumerId) {
        List<Order> orders = orderRepository.findByConsumerIdOrderByCreatedAtDesc(consumerId);
        return populateOrderDetails(orders);
    }

    public List<OrderDetailsDTO> getOrdersByDistributorFull(String distributorId) {
        List<Order> orders = orderRepository.findByDistributorId(distributorId);
        return populateOrderDetails(orders);
    }

    public List<OrderDetailsDTO> getRecentOrdersByConsumer(String consumerId) {
        List<Order> orders = orderRepository.findByConsumerIdOrderByCreatedAtDesc(consumerId);
        return populateOrderDetails(orders.stream().limit(5).collect(Collectors.toList()));
    }

    public List<Order> getOrdersByFarmer(String farmerId) {
        return orderRepository.findByFarmerId(farmerId);
    }

    public List<Order> getOrdersByConsumer(String consumerId) {
        return orderRepository.findByConsumerIdOrderByCreatedAtDesc(consumerId);
    }

    private List<OrderDetailsDTO> populateOrderDetails(List<Order> orders) {
        if (orders == null || orders.isEmpty())
            return List.of();

        List<Long> listingIds = orders.stream()
                .map(Order::getListingId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        Map<Long, Listing> listings = new java.util.HashMap<>();
        if (!listingIds.isEmpty()) {
            listingRepository.findAllById(listingIds).forEach(l -> {
                if (l != null && l.getListingId() != null)
                    listings.put(l.getListingId(), l);
            });
        }

        Set<String> userIds = new java.util.HashSet<>();
        Set<Long> cropIds = new java.util.HashSet<>();

        orders.forEach(o -> {
            if (o.getDistributorId() != null)
                userIds.add(o.getDistributorId());
            if (o.getConsumerId() != null)
                userIds.add(o.getConsumerId());
        });

        listings.values().forEach(l -> {
            if (l.getFarmerId() != null)
                userIds.add(l.getFarmerId());
            if (l.getCropId() != null)
                cropIds.add(l.getCropId());
        });

        Map<Long, Crop> crops = new java.util.HashMap<>();
        if (!cropIds.isEmpty()) {
            cropRepository.findAllById(cropIds).forEach(c -> {
                if (c != null && c.getCropId() != null)
                    crops.put(c.getCropId(), c);
            });
        }

        Map<String, User> users = new java.util.HashMap<>();
        if (!userIds.isEmpty()) {
            userRepository.findAllById(userIds).forEach(u -> {
                if (u != null && u.getId() != null)
                    users.put(u.getId(), u);
            });
        }

        return orders.stream()
                .map(o -> buildSafeDTOWithMaps(o, listings, crops, users))
                .toList();
    }

    private OrderDetailsDTO buildSafeDTOWithMaps(Order order, Map<Long, Listing> listings,
            Map<Long, Crop> crops, Map<String, User> users) {
        OrderDetailsDTO dto = new OrderDetailsDTO();
        dto.setOrderId(order.getOrderId());
        dto.setOrderCode("ORD-" + order.getOrderId());
        dto.setQuantity(order.getQuantity());
        dto.setPricePerKg(order.getPricePerKg());
        dto.setTotalAmount(order.getTotalAmount());
        dto.setStatus(order.getStatus());
        dto.setTrackingNumber(order.getTrackingNumber());
        dto.setTransitLocation(order.getTransitLocation());
        dto.setWarehouseLocation(order.getWarehouseLocation());
        dto.setCreatedAt(order.getCreatedAt());
        dto.setExpectedDelivery(order.getExpectedDelivery());
        dto.setInTransitAt(order.getInTransitAt());
        dto.setDeliveredAt(order.getDeliveredAt());
        dto.setWarehouseAt(order.getWarehouseAt());
        dto.setUpdatedAt(order.getUpdatedAt());
        dto.setPaymentMethod(order.getPaymentMethod());
        dto.setPaymentStatus(order.getPaymentStatus());
        dto.setDistributorStatus(order.getDistributorStatus());
        dto.setFarmerPaymentStatus(order.getFarmerPaymentStatus());
        dto.setDeliveryAddress(order.getDeliveryAddress());
        dto.setContactNumber(order.getContactNumber());
        dto.setConsumerId(order.getConsumerId());

        Listing listing = listings.get(order.getListingId());
        if (listing != null) {
            Crop c = crops.get(listing.getCropId());
            if (c != null) {
                dto.setCropName(c.getCropName());
                dto.setCropType(c.getCropType());
                dto.setCropImageUrl(c.getCropImageUrl());
            }
            User f = users.get(listing.getFarmerId());
            if (f != null) {
                dto.setFarmerName(f.getName());
                dto.setFarmerContact(f.getPhone());
            }
        }

        User d = users.get(order.getDistributorId());
        if (d != null) {
            dto.setDistributorName(d.getName());
            dto.setDistributorContact(d.getPhone());
        }

        return dto;
    }

    @Transactional
    public Order setExpectedDelivery(Long orderId, String distributorId, LocalDateTime expectedDelivery) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Order not found"));
        if (!Objects.equals(order.getDistributorId(), distributorId))
            throw new RuntimeException("Unauthorized distributor");
        order.setExpectedDelivery(expectedDelivery);
        order.setUpdatedAt(LocalDateTime.now());
        return orderRepository.save(order);
    }
}
