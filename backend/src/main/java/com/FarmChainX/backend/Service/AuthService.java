package com.FarmChainX.backend.Service;

import com.FarmChainX.backend.Model.User;
import com.FarmChainX.backend.Repository.UserRepository;
import com.FarmChainX.backend.Security.JwtService;
import com.FarmChainX.backend.Model.OneTimePassword;
import com.FarmChainX.backend.Repository.OneTimePasswordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.UUID;
import java.util.Optional;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EmailService emailService;
    private final AuthenticationManager authenticationManager;
    private final OneTimePasswordRepository otpRepository;
    private final SmsService smsService;

    public User register(User user) {
        // Check if email already exists
        if (userRepository.findFirstByEmail(user.getEmail()).isPresent()) {
            throw new RuntimeException("Email address has already been registered");
        }

        if (user.getPhone() == null || user.getPhone().trim().isEmpty()) {
            throw new RuntimeException("Mobile number is required");
        }
        
        if (userRepository.findFirstByPhone(user.getPhone()).isPresent()) {
            throw new RuntimeException("Mobile number has already been registered");
        }

        // Generate role-based short ID
        String prefix = (user.getRole() != null && user.getRole().length() >= 3)
                ? user.getRole().substring(0, 3).toUpperCase()
                : "USR";

        String shortId = UUID.randomUUID().toString().replace("-", "").substring(0, 6);
        user.setId(prefix + "-" + shortId);

        // Hash password
        user.setPassword(passwordEncoder.encode(user.getPassword()));

        // Default constraints
        if (user.getRole() == null || user.getRole().isEmpty()) {
            user.setRole("BUYER");
        }
        user.setBlocked(false);
        user.setVerified(true);
        user.setBalance(0.0);

        // Verification token
        String token = UUID.randomUUID().toString();
        user.setVerificationToken(token);

        User savedUser = userRepository.save(user);

        // Send email
        try {
            emailService.sendVerificationEmail(user.getEmail(), token);
        } catch (Exception e) {
            // Log error but don't fail registration for now
        }

        return savedUser;
    }

    public String authenticate(String identifier, String password) {
        User user = userRepository.findFirstByEmail(identifier)
                .orElseGet(() -> userRepository.findFirstByPhone(identifier).orElse(null));

        if (user == null) {
            throw new RuntimeException("Invalid Email/Mobile or Password");
        }

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(user.getEmail(), password));
        } catch (org.springframework.security.core.AuthenticationException e) {
            throw new RuntimeException("Invalid Email/Mobile or Password");
        }

        return jwtService.generateToken(user);
    }

    public void generateAndSendOtp(String identifier) {
        User user = userRepository.findFirstByEmail(identifier)
                .orElseGet(() -> userRepository.findFirstByPhone(identifier).orElse(null));

        if (user == null) {
            throw new RuntimeException("User not found");
        }

        // Deactivate old active OTPs
        List<OneTimePassword> activeOtps = otpRepository.findAllByUserIdAndStatus(user.getId(), "ACTIVE");
        activeOtps.forEach(o -> o.setStatus("EXPIRED"));
        otpRepository.saveAll(activeOtps);

        // Generate 6-digit OTP
        String otpCode = String.valueOf((int) (Math.random() * 900000) + 100000);

        OneTimePassword otp = OneTimePassword.builder()
                .userId(user.getId())
                .otpCode(otpCode)
                .expiryTime(LocalDateTime.now().plusMinutes(5))
                .status("ACTIVE")
                .attempts(0)
                .build();

        otpRepository.save(otp);

        // Send OTP via Email or SMS based on identifier type
        if (identifier.contains("@")) {
            // Email-based OTP
            String emailBody = String.join("\n",
                    "Hello " + user.getName() + ",",
                    "",
                    "Your FarmChainX login OTP is:",
                    "",
                    "  " + otpCode,
                    "",
                    "This OTP is valid for 5 minutes.",
                    "Do NOT share this code with anyone.",
                    "",
                    "If you did not request this OTP, please ignore this email.",
                    "",
                    "— FarmChainX Security Team");
            // Dispatch email asynchronously so it doesn't block the UI
            java.util.concurrent.CompletableFuture.runAsync(() -> {
                try {
                    emailService.sendSimpleEmail(
                            user.getEmail(),
                            "FarmChainX Login OTP: " + otpCode,
                            emailBody);
                    System.out.println("\n✅ [DEV] OTP Email sent to: " + user.getEmail());
                } catch (Exception e) {
                    System.err.println("\n⚠️ [DEV MODE] Failed to send email (SMTP not configured).");
                    System.err.println("⚠️ OTP Code for " + user.getEmail() + " is: " + otpCode + "\n");
                }
            });
        } else {
            // Dispatch SMS asynchronously so it doesn't block the UI
            java.util.concurrent.CompletableFuture.runAsync(() -> {
                smsService.sendOtpSmsQuick(user.getPhone(), otpCode);
            });
        }
    }

    public String verifyOtpAndLogin(String identifier, String otpCode) {
        User user = userRepository.findFirstByEmail(identifier)
                .orElseGet(() -> userRepository.findFirstByPhone(identifier).orElse(null));

        if (user == null) {
            throw new RuntimeException("User not found");
        }

        Optional<OneTimePassword> otpOpt = otpRepository.findFirstByUserIdAndStatusOrderByExpiryTimeDesc(user.getId(),
                "ACTIVE");

        if (otpOpt.isEmpty()) {
            throw new RuntimeException("No active OTP found");
        }

        OneTimePassword otp = otpOpt.get();

        if (otp.getExpiryTime().isBefore(LocalDateTime.now())) {
            otp.setStatus("EXPIRED");
            otpRepository.save(otp);
            throw new RuntimeException("Invalid or Expired OTP");
        }

        if (otp.getAttempts() >= 3) {
            otp.setStatus("EXPIRED");
            otpRepository.save(otp);
            throw new RuntimeException("Maximum attempts reached. Please resend OTP.");
        }

        if (!otp.getOtpCode().equals(otpCode)) {
            otp.setAttempts(otp.getAttempts() + 1);
            otpRepository.save(otp);
            throw new RuntimeException("Invalid or Expired OTP");
        }

        // Success
        otp.setStatus("USED");
        otpRepository.save(otp);

        return jwtService.generateToken(user);
    }

    public boolean verifyEmail(String token) {
        User user = userRepository.findByVerificationToken(token);
        if (user != null) {
            user.setVerified(true);
            user.setVerificationToken(null);
            userRepository.save(user);
            return true;
        }
        return false;
    }

    public void forgotPassword(String email) {
        User user = userRepository.findFirstByEmail(email).orElse(null);
        if (user != null) {
            String token = UUID.randomUUID().toString();
            user.setResetToken(token);
            user.setResetTokenExpiry(LocalDateTime.now().plusMinutes(15));
            userRepository.save(user);
            emailService.sendPasswordResetEmail(email, token);
        }
    }

    public boolean resetPassword(String token, String newPassword) {
        User user = userRepository.findByResetToken(token);
        if (user != null && user.getResetTokenExpiry().isAfter(LocalDateTime.now())) {
            user.setPassword(passwordEncoder.encode(newPassword));
            user.setResetToken(null);
            user.setResetTokenExpiry(null);
            userRepository.save(user);
            return true;
        }
        return false;
    }

    public User getUser(String email) {
        return userRepository.findFirstByEmail(email).orElse(null);
    }

    public User getUserByEmailOrPhone(String identifier) {
        return userRepository.findFirstByEmail(identifier)
                .orElseGet(() -> userRepository.findFirstByPhone(identifier).orElse(null));
    }

    public boolean emailExists(String email) {
        return userRepository.findFirstByEmail(email).isPresent();
    }

    public boolean phoneExists(String phone) {
        return userRepository.findFirstByPhone(phone).isPresent();
    }
}