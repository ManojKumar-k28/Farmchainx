package com.FarmChainX.backend.Exception;

import com.FarmChainX.backend.Dto.ApiResponse;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;

@ControllerAdvice
public class GlobalExceptionHandler {

    /**
     * Handle known business-logic errors (e.g. "User not found", "Invalid OTP")
     * These must return 400 Bad Request, NOT 500.
     */
    @ExceptionHandler(RuntimeException.class)
    public ResponseEntity<ApiResponse<String>> handleRuntimeException(RuntimeException e) {
        String message = e.getMessage() != null ? e.getMessage() : "An unexpected error occurred";

        // Classify business-level errors as 400 Bad Request
        if (isBusinessError(message)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(ApiResponse.error(message));
        }

        // Log genuine server errors
        System.err.println("❌ RuntimeException caught by GlobalExceptionHandler: " + message);

        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResponse.error("Internal Server Error: " + message));
    }

    /**
     * Handle Spring validation errors (@Valid, @NotNull etc.)
     */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiResponse<String>> handleValidationException(MethodArgumentNotValidException e) {
        String message = e.getBindingResult().getFieldErrors().stream()
                .map(fe -> fe.getField() + ": " + fe.getDefaultMessage())
                .findFirst()
                .orElse("Validation failed");
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(ApiResponse.error(message));
    }

    /**
     * Spring Security authentication exceptions → 401
     */
    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiResponse<String>> handleAuthException(AuthenticationException e) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(ApiResponse.error("Authentication failed: " + e.getMessage()));
    }

    /**
     * Spring Security access denied → 403
     */
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiResponse<String>> handleAccessDenied(AccessDeniedException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(ApiResponse.error("Access denied: " + e.getMessage()));
    }

    /**
     * Catch-all for unexpected exceptions → 500
     */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiResponse<String>> handleGeneralException(Exception e) {
        System.err.println("❌ Unexpected Exception: " + e.getMessage());
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(ApiResponse.error(e.getMessage() != null ? e.getMessage() : "An unexpected error occurred"));
    }

    /**
     * Classify known business-level error messages that should be 400, not 500.
     */
    private boolean isBusinessError(String message) {
        if (message == null)
            return false;
        String msg = message.toLowerCase();
        return msg.contains("not found")
                || msg.contains("already")
                || msg.contains("exists")
                || msg.contains("invalid")
                || msg.contains("expired")
                || msg.contains("mismatch")
                || msg.contains("incorrect")
                || msg.contains("maximum attempts")
                || msg.contains("no active otp")
                || msg.contains("email address has already")
                || msg.contains("user not found")
                || msg.contains("invalid or expired")
                || msg.contains("invalid email")
                || msg.contains("invalid mobile")
                || msg.contains("invalid login")
                || msg.contains("password")
                || msg.contains("insufficient")
                || msg.contains("otp");
    }
}
