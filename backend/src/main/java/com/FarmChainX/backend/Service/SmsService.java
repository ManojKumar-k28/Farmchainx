package com.FarmChainX.backend.Service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.Map;

/**
 * SmsService — sends OTP via Fast2SMS (India-first SMS provider).
 *
 * FREE tier setup:
 * 1. Register at https://www.fast2sms.com (free ₹50 credits included)
 * 2. Go to: Dev API → API Key → copy the key
 * 3. Paste the key into application.properties: fast2sms.api.key=YOUR_KEY_HERE
 * 4. Restart the backend — real SMS will be sent immediately
 *
 * When key is "DISABLED", the OTP is printed to console (dev-only mode).
 */
@Service
public class SmsService {

    private static final Logger logger = LoggerFactory.getLogger(SmsService.class);

    @Value("${fast2sms.api.key:DISABLED}")
    private String fast2SmsApiKey;

    @Value("${fast2sms.api.url:https://www.fast2sms.com/dev/bulkV2}")
    private String smsApiUrl;

    private final RestTemplate restTemplate = new RestTemplate();

    /**
     * Send an OTP SMS to an Indian mobile number.
     *
     * @param phone Mobile number (10 digits, with or without country code)
     * @param otp   6-digit OTP code
     */
    public void sendOtpSms(String phone, String otp) {
        String normalizedPhone = normalizePhone(phone);

        if ("DISABLED".equalsIgnoreCase(fast2SmsApiKey) || fast2SmsApiKey == null || fast2SmsApiKey.isBlank()) {
            // ===== DEV MODE — print OTP to console =====
            printDevOtp(normalizedPhone, otp);
            return;
        }

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.set("authorization", fast2SmsApiKey);
            headers.setContentType(MediaType.APPLICATION_JSON);

            /*
             * Fast2SMS OTP route params:
             * variables_values → the OTP digits (auto-inserted into DLT template)
             * route → "otp" uses the DLT-registered OTP template
             * numbers → 10-digit Indian mobile number
             *
             * The DLT template reads:
             * "Your OTP is {#var#}. Valid for 5 minutes. - FarmChainX"
             */
            Map<String, Object> body = new HashMap<>();
            body.put("variables_values", otp);
            body.put("route", "otp");
            body.put("numbers", normalizedPhone);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
            ResponseEntity<String> response = restTemplate.postForEntity(smsApiUrl, request, String.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                logger.info("✅ SMS OTP sent to +91{}", normalizedPhone);
            } else {
                logger.error("❌ SMS send failed for {}: {}", normalizedPhone, response.getBody());
                printDevOtp(normalizedPhone, otp); // fallback — show in console
            }
        } catch (Exception e) {
            logger.error("❌ SMS service error for +91{}: {}", normalizedPhone, e.getMessage());
            printDevOtp(normalizedPhone, otp); // fallback — show in console so login still works
        }
    }

    /**
     * Send an OTP via Fast2SMS using the Quick SMS (non-DLT) route.
     * Useful for testing when DLT registration is pending.
     *
     * This uses a custom message body instead of a registered template.
     * NOTE: Non-DLT messages may be blocked on some networks. Use OTP route for
     * production.
     */
    public void sendOtpSmsQuick(String phone, String otp) {
        String normalizedPhone = normalizePhone(phone);

        if ("DISABLED".equalsIgnoreCase(fast2SmsApiKey) || fast2SmsApiKey == null || fast2SmsApiKey.isBlank()) {
            printDevOtp(normalizedPhone, otp);
            return;
        }

        try {
            HttpHeaders headers = new HttpHeaders();
            headers.set("authorization", fast2SmsApiKey);
            headers.setContentType(MediaType.APPLICATION_JSON);

            // Quick SMS route — sends a custom message (no DLT needed for testing)
            Map<String, Object> body = new HashMap<>();
            body.put("message", "FarmChainX OTP: " + otp + ". Valid for 5 minutes. Do NOT share this code.");
            body.put("language", "english");
            body.put("route", "q"); // Quick SMS route
            body.put("numbers", normalizedPhone);

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);
            ResponseEntity<String> response = restTemplate.postForEntity(smsApiUrl, request, String.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                logger.info("✅ Quick SMS OTP sent to +91{}", normalizedPhone);
            } else {
                logger.error("❌ Quick SMS failed for {}: {}", normalizedPhone, response.getBody());
                printDevOtp(normalizedPhone, otp);
            }
        } catch (Exception e) {
            logger.error("❌ Quick SMS error for +91{}: {}", normalizedPhone, e.getMessage());
            printDevOtp(normalizedPhone, otp);
        }
    }

    // ──────────────────────────────────────────────────────────────────────────
    // Helpers
    // ──────────────────────────────────────────────────────────────────────────

    private String normalizePhone(String phone) {
        if (phone == null)
            return "";
        phone = phone.trim().replaceAll("[^0-9]", ""); // keep digits only
        if (phone.startsWith("91") && phone.length() == 12) {
            phone = phone.substring(2);
        }
        if (phone.startsWith("0") && phone.length() == 11) {
            phone = phone.substring(1);
        }
        return phone;
    }

    private void printDevOtp(String phone, String otp) {
        String border = "═".repeat(43);
        logger.warn("⚠️  [DEV MODE] OTP for {} → {}", phone, otp);
        System.out.println("\n╔" + border + "╗");
        System.out.printf("║  📱 FarmChainX OTP  (Fast2SMS key: DISABLED) %n");
        System.out.println("╠" + border + "╣");
        System.out.printf("║  %-12s : %-27s ║%n", "Phone", "+91 " + phone);
        System.out.printf("║  %-12s : %-27s ║%n", "OTP Code", otp);
        System.out.printf("║  %-12s : %-27s ║%n", "Valid for", "5 minutes");
        System.out.printf("║  %-12s : %-27s ║%n", "Action", "Set fast2sms.api.key to enable");
        System.out.println("╚" + border + "╝\n");
    }
}
