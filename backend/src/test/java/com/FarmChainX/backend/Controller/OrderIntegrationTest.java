package com.FarmChainX.backend.Controller;

import com.FarmChainX.backend.BaseIntegrationTest;
import com.FarmChainX.backend.Model.*;
import com.FarmChainX.backend.Repository.*;
import com.FarmChainX.backend.enums.OrderStatus;
import com.FarmChainX.backend.enums.PaymentMethod;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;

import java.time.LocalDateTime;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class OrderIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private ListingRepository listingRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CropRepository cropRepository;

    private User consumer;
    private User farmer;
    private Listing listing;

    @BeforeEach
    void setUp() {
        // Setup Farmer
        farmer = new User();
        farmer.setId("farmer_id_1");
        farmer.setName("Farmer Joe");
        farmer.setEmail("joe@farmer.com");
        farmer.setRole("FARMER");
        farmer.setBalance(0.0);
        farmer.setPhone("9998887776");
        userRepository.save(farmer);

        // Setup Consumer
        consumer = new User();
        consumer.setId("consumer_id_1");
        consumer.setName("Consumer Sam");
        consumer.setEmail("sam@consumer.com");
        consumer.setRole("BUYER");
        consumer.setPhone("9998887777");
        userRepository.save(consumer);

        // Setup Listing
        listing = new Listing();
        listing.setFarmerId("farmer_id_1");
        listing.setCropId(1L);
        listing.setBatchId("BATCH-001");
        listing.setPrice(100.0);
        listing.setQuantity(50.0);
        listing.setStatus("ACTIVE");
        listing.setFarmerProfit(95.0);
        listing = listingRepository.save(listing);
    }

    @AfterEach
    void tearDown() {
        orderRepository.deleteAll();
        listingRepository.deleteAll();
        userRepository.deleteAll();
        cropRepository.deleteAll();
    }

    @Test
    @WithMockUser(username = "consumer_id_1", roles = {"BUYER"})
    void testPlaceOrder_Success() throws Exception {
        Map<String, Object> orderRequest = Map.of(
                "listingId", listing.getListingId(),
                "requestedQty", 5.0,
                "deliveryAddress", "123 Main St",
                "contactNumber", "9876543210",
                "paymentMethod", "COD"
        );

        mockMvc.perform(post("/api/v1/orders")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(orderRequest)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.totalAmount").value(500.0))
                .andExpect(jsonPath("$.data.status").value("PENDING_PAYMENT"));

        Listing updatedListing = listingRepository.findById(listing.getListingId()).orElseThrow();
        assertEquals(45.0, updatedListing.getQuantity());
    }

    @Test
    @WithMockUser(username = "consumer_id_1", roles = {"BUYER"})
    void testPlaceOrder_InsufficientQuantity() throws Exception {
        Map<String, Object> orderRequest = Map.of(
                "listingId", listing.getListingId(),
                "requestedQty", 100.0,
                "deliveryAddress", "123 Main St",
                "contactNumber", "9876543210",
                "paymentMethod", "COD"
        );

        mockMvc.perform(post("/api/v1/orders")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(orderRequest)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Insufficient quantity"));
    }

    @Test
    @WithMockUser(username = "dist_1", roles = {"DISTRIBUTOR"})
    void testUpdateOrderStatus() throws Exception {
        // Arrange: Place an order first manually
        Order order = new Order();
        order.setListingId(listing.getListingId());
        order.setConsumerId(consumer.getId());
        order.setDistributorId("dist_1");
        order.setQuantity(10.0);
        order.setTotalAmount(1000.0);
        order.setStatus(OrderStatus.PENDING_PAYMENT);
        order.setPaymentMethod(PaymentMethod.COD);
        order = orderRepository.save(order);

        Map<String, String> statusUpdate = Map.of("status", "SHIPPED");

        // Act & Assert
        mockMvc.perform(patch("/api/v1/orders/" + order.getOrderId() + "/status")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(statusUpdate)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("SHIPPED"));
    }
}
