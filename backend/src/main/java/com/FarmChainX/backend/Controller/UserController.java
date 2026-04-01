package com.FarmChainX.backend.Controller;

import com.FarmChainX.backend.Dto.ApiResponse;
import com.FarmChainX.backend.Model.User;
import com.FarmChainX.backend.Repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserRepository userRepository;
    private final com.FarmChainX.backend.Repository.CropRepository cropRepository;
    private final com.FarmChainX.backend.Service.CropService cropService;

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<User>> getUser(@PathVariable String id) {
        return userRepository.findById(id)
                .map(user -> ResponseEntity.ok(ApiResponse.success("User retrieved successfully", user)))
                .orElse(ResponseEntity.status(404).body(ApiResponse.<User>error("User not found")));
    }

    @PutMapping("/{id}")
    @org.springframework.cache.annotation.CacheEvict(value = { "batches", "crops", "marketplaceListings",
            "traces" }, allEntries = true)
    public ResponseEntity<ApiResponse<User>> updateProfile(@PathVariable String id, @RequestBody User userDetails) {
        return userRepository.findById(id)
                .map(user -> {
                    if (hasText(userDetails.getName())) {
                        user.setName(userDetails.getName().trim());
                    }
                    if (userDetails.getPhone() != null) {
                        user.setPhone(userDetails.getPhone().trim());
                    }
                    if (userDetails.getState() != null) {
                        user.setState(userDetails.getState().trim());
                    }
                    if (userDetails.getDistrict() != null) {
                        user.setDistrict(userDetails.getDistrict().trim());
                    }
                    if (userDetails.getLocation() != null) {
                        user.setLocation(userDetails.getLocation().trim());
                    }
                    if (userDetails.getProfileImageUrl() != null) {
                        user.setProfileImageUrl(userDetails.getProfileImageUrl());
                    }

                    // Sync crops location if user is a farmer
                    if (user.getRole() != null && user.getRole().equalsIgnoreCase("FARMER")) {
                        try {
                            cropRepository.updateLocationByFarmerId(id, userDetails.getLocation());
                        } catch (Exception e) {
                            System.err.println("⚠️ Sync crop location failed: " + e.getMessage());
                        }
                    }

                    User updatedUser = userRepository.save(user);
                    return ResponseEntity.ok(ApiResponse.success("Profile updated successfully", updatedUser));
                })
                .orElse(ResponseEntity.status(404).body(ApiResponse.<User>error("User not found")));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<java.util.List<User>>> getAllUsers() {
        return ResponseEntity.ok(ApiResponse.success("Users retrieved", userRepository.findAll()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<String>> deleteUser(@PathVariable String id) {
        if (userRepository.existsById(id)) {
            userRepository.deleteById(id);
            return ResponseEntity.ok(ApiResponse.success("User deleted", id));
        }
        return ResponseEntity.status(404).body(ApiResponse.<String>error("User not found"));
    }

    @PostMapping("/block/{id}")
    public ResponseEntity<?> toggleBlock(@PathVariable String id, @RequestParam(required = false) Integer days) {
        return userRepository.findById(id).map(user -> {
            user.setBlocked(!user.getBlocked());
            if (days != null && user.getBlocked()) {
                user.setBlockedUntil(LocalDateTime.now().plusDays(days));
            } else {
                user.setBlockedUntil(null);
            }
            userRepository.save(user);
            return ResponseEntity.ok(user);
        }).orElse(ResponseEntity.notFound().build());
    }

    private boolean hasText(String value) {
        return value != null && !value.trim().isEmpty();
    }

    @PostMapping(value = "/{id}/upload-profile-image", consumes = "multipart/form-data")
    public ResponseEntity<ApiResponse<String>> uploadProfileImage(@PathVariable String id,
            @RequestPart("image") org.springframework.web.multipart.MultipartFile image) {
        return userRepository.findById(id)
                .map(user -> {
                    try {
                        String imageUrl = cropService.saveCropImage(image);
                        user.setProfileImageUrl(imageUrl);
                        userRepository.save(user);
                        return ResponseEntity.ok(ApiResponse.success("Profile image uploaded", imageUrl));
                    } catch (Exception e) {
                        return ResponseEntity.status(500)
                                .body(ApiResponse.<String>error("Upload failed: " + e.getMessage()));
                    }
                })
                .orElse(ResponseEntity.status(404).body(ApiResponse.<String>error("User not found")));
    }
}
