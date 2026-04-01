package com.FarmChainX.backend.Controller;

import com.FarmChainX.backend.Service.PaymentService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/payments")
@CrossOrigin(origins = "*")
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @PostMapping("/create-order")
    public ResponseEntity<?> createOrder(@RequestParam Double amount) {
        try {
            String receipt = "RCPT_" + UUID.randomUUID().toString().substring(0, 8);
            Map<String, Object> order = paymentService.createRazorpayOrder(amount, receipt);
            return ResponseEntity.ok(Map.of("success", true, "data", order));
        } catch (Exception e) {
            return ResponseEntity.status(500).body(Map.of("success", false, "message", e.getMessage()));
        }
    }

    @GetMapping("/upi-deep-link")
    public ResponseEntity<?> getUpiQR(@RequestParam Double amount, @RequestParam String orderId) {
        String upiLink = paymentService.generateUpiQR(amount, orderId);
        return ResponseEntity.ok(Map.of(
                "success", true,
                "data", Map.of(
                        "upi_url", upiLink,
                        "amount", amount,
                        "note", "Payment for Order #" + orderId)));
    }

    @PostMapping("/verify-payment")
    public ResponseEntity<?> verifyPayment(@RequestBody Map<String, String> data) {
        String orderId = data.get("razorpay_order_id");
        String paymentId = data.get("razorpay_payment_id");
        String signature = data.get("razorpay_signature");

        boolean isValid = paymentService.verifySignature(orderId, paymentId, signature);
        return ResponseEntity.ok(Map.of("success", isValid));
    }
}
