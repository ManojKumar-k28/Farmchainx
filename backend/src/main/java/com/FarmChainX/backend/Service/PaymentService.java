package com.FarmChainX.backend.Service;

import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class PaymentService {

    @Value("${razorpay.key.id:}")
    private String keyId;

    @Value("${razorpay.key.secret:}")
    private String keySecret;

    private RazorpayClient client;

    private void initClient() {
        if (client == null && !keyId.isEmpty() && !keySecret.isEmpty()) {
            try {
                client = new RazorpayClient(keyId, keySecret);
            } catch (Exception e) {
                client = null;
                System.err.println("Razorpay SDK unavailable. Falling back to MOCK mode: " + e.getMessage());
            }
        }
    }

    public Map<String, Object> createRazorpayOrder(Double amount, String receipt) {
        initClient();

        if (client == null) {
            // MOCK MODE: Return simulated Razorpay order if keys aren't configured
            System.out.println("⚠️ Razorpay keys missing. Running in MOCK mode.");
            Map<String, Object> mockOrder = new HashMap<>();
            mockOrder.put("id", "order_" + UUID.randomUUID().toString().substring(0, 14));
            mockOrder.put("amount", (int) (amount * 100));
            mockOrder.put("currency", "INR");
            mockOrder.put("status", "created");
            mockOrder.put("receipt", receipt);
            mockOrder.put("mock", true);
            return mockOrder;
        }

        JSONObject orderRequest = new JSONObject();
        orderRequest.put("amount", (int) (amount * 100)); // amount in paise
        orderRequest.put("currency", "INR");
        orderRequest.put("receipt", receipt);

        try {
            Order razorpayOrder = client.orders.create(orderRequest);
            return new JSONObject(razorpayOrder.toString()).toMap();
        } catch (Exception e) {
            Map<String, Object> fallbackOrder = new HashMap<>();
            fallbackOrder.put("id", "order_" + UUID.randomUUID().toString().substring(0, 14));
            fallbackOrder.put("amount", (int) (amount * 100));
            fallbackOrder.put("currency", "INR");
            fallbackOrder.put("status", "created");
            fallbackOrder.put("receipt", receipt);
            fallbackOrder.put("mock", true);
            fallbackOrder.put("error", "Razorpay unavailable; mock order generated");
            return fallbackOrder;
        }
    }

    /**
     * Generates a UPI Payment Link QR Code
     */
    public String generateUpiQR(Double amount, String orderId) {
        // In a real scenario, you can use Razorpay's QR Code API
        // For demonstration/simulation, we generate a standard UPI deep link (which
        // works with all Indian UPI apps)
        // Format: upi://pay?pa=VPA&pn=NAME&am=AMOUNT&cu=INR&tn=NOTE

        String vpa = "farmchainx@okaxis"; // This would be the platform/farmer VPA
        String name = "FarmChainX Marketplace";
        String note = "Order " + orderId;

        return String.format("upi://pay?pa=%s&pn=%s&am=%.2f&cu=INR&tn=%s",
                vpa, name, amount, note.replace(" ", "%20"));
    }

    /**
     * Verifies the Razorpay signature to ensure authenticity
     */
    public boolean verifySignature(String orderId, String paymentId, String signature) {
        if (client == null)
            return true; // Always true in mock mode

        try {
            JSONObject attributes = new JSONObject();
            attributes.put("razorpay_order_id", orderId);
            attributes.put("razorpay_payment_id", paymentId);
            attributes.put("razorpay_signature", signature);

            return com.razorpay.Utils.verifyPaymentSignature(attributes, keySecret);
        } catch (Exception e) {
            return false;
        }
    }
}
