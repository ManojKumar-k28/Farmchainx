package com.FarmChainX.backend.Controller;

import com.FarmChainX.backend.Dto.ApiResponse;
import com.FarmChainX.backend.Dto.AuthResponse;
import com.FarmChainX.backend.Model.User;
import com.FarmChainX.backend.Service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<User>> register(@RequestBody User user) {
        User saved = authService.register(user);
        saved.setPassword(null);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Registration successful. Please check your email to verify your account.",
                        saved));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@RequestBody Map<String, String> request) {
        String identifier = request.get("identifier") != null ? request.get("identifier") : request.get("email");
        String password = request.get("password");

        String token = authService.authenticate(identifier, password);
        User user = authService.getUser(identifier != null && identifier.contains("@") ? identifier : null);
        if (user == null)
            user = authService.getUserByEmailOrPhone(identifier);

        user.setPassword(null);
        return ResponseEntity.ok(ApiResponse.success("Login successful",
                AuthResponse.builder()
                        .token(token)
                        .message("Welcome back!")
                        .user(user)
                        .build()));
    }

    @PostMapping("/otp/send")
    public ResponseEntity<ApiResponse<String>> sendOtp(@RequestBody Map<String, String> request) {
        String identifier = request.get("identifier");
        authService.generateAndSendOtp(identifier);
        return ResponseEntity.ok(ApiResponse.success("OTP sent successfully to " + identifier));
    }

    @PostMapping("/otp/verify")
    public ResponseEntity<ApiResponse<AuthResponse>> verifyOtp(@RequestBody Map<String, String> request) {
        String identifier = request.get("identifier");
        String otp = request.get("otp");

        String token = authService.verifyOtpAndLogin(identifier, otp);
        User user = authService.getUserByEmailOrPhone(identifier);

        user.setPassword(null);
        return ResponseEntity.ok(ApiResponse.success("OTP verification successful",
                AuthResponse.builder()
                        .token(token)
                        .message("Welcome back!")
                        .user(user)
                        .build()));
    }

    @GetMapping("/verify")
    public ResponseEntity<ApiResponse<String>> verify(@RequestParam String token) {
        boolean success = authService.verifyEmail(token);
        if (success) {
            return ResponseEntity.ok(ApiResponse.success("Email verified successfully"));
        }
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("Invalid or expired token"));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<String>> forgotPassword(@RequestBody Map<String, String> request) {
        authService.forgotPassword(request.get("email"));
        return ResponseEntity
                .ok(ApiResponse.success("If an account exists with that email, a reset link has been sent."));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<ApiResponse<String>> resetPassword(@RequestBody Map<String, String> request) {
        boolean success = authService.resetPassword(request.get("token"), request.get("newPassword"));
        if (success) {
            return ResponseEntity.ok(ApiResponse.success("Password reset successfully"));
        }
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(ApiResponse.error("Invalid or expired reset token"));
    }

    @GetMapping("/check-email")
    public ResponseEntity<ApiResponse<Boolean>> checkEmail(@RequestParam String email) {
        return ResponseEntity.ok(ApiResponse.success(authService.emailExists(email)));
    }

    @GetMapping("/check-phone")
    public ResponseEntity<ApiResponse<Boolean>> checkPhone(@RequestParam String phone) {
        return ResponseEntity.ok(ApiResponse.success(authService.phoneExists(phone)));
    }
}