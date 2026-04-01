package com.FarmChainX.backend.Controller;

import java.util.Map;
import java.util.List;

import com.FarmChainX.backend.Dto.ApiResponse;
import com.FarmChainX.backend.Model.User;
import com.FarmChainX.backend.Model.Crop;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.FarmChainX.backend.Repository.CropRepository;
import com.FarmChainX.backend.Repository.UserRepository;
import com.FarmChainX.backend.Service.AdminService;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

    private final AdminService adminService;
    private final UserRepository userRepository;
    private final CropRepository cropRepository;

    public AdminController(AdminService adminService,
            UserRepository userRepository,
            CropRepository cropRepository) {
        this.adminService = adminService;
        this.userRepository = userRepository;
        this.cropRepository = cropRepository;
    }

    // ---------------- REGISTER ADMIN ----------------
    @PostMapping("/register")
    @CacheEvict(value = "adminStats", allEntries = true)
    public ResponseEntity<ApiResponse<?>> registerAdmin(@RequestBody Map<String, String> body) {
        return ResponseEntity
                .ok(ApiResponse.success("Admin registered successfully", adminService.registerAdmin(body)));
    }

    // ---------------- LOGIN ADMIN ----------------
    @PostMapping("/login")
    public ResponseEntity<?> loginAdmin(@RequestBody Map<String, String> body) {
        // Keeping dynamic response for login as it might return different types
        return adminService.loginAdmin(body);
    }

    // ---------------- DASHBOARD STATS ----------------
    @GetMapping("/stats")
    @Cacheable("adminStats")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getStats() {
        return ResponseEntity.ok(ApiResponse.success(adminService.getStats()));
    }

    @GetMapping("/admins")
    public ResponseEntity<ApiResponse<List<User>>> getAdmins() {
        return ResponseEntity.ok(ApiResponse.success(userRepository.findByRole("ADMIN")));
    }

    // ---------------- FETCH FARMERS ----------------
    @GetMapping("/farmers")
    public ResponseEntity<ApiResponse<List<User>>> getFarmers() {
        return ResponseEntity.ok(ApiResponse.success(userRepository.findByRole("FARMER")));
    }

    // ---------------- FETCH DISTRIBUTORS ----------------
    @GetMapping("/distributors")
    public ResponseEntity<ApiResponse<List<User>>> getDistributors() {
        return ResponseEntity.ok(ApiResponse.success(userRepository.findByRole("DISTRIBUTOR")));
    }

    // ---------------- FETCH CONSUMERS ----------------
    @GetMapping("/consumers")
    public ResponseEntity<ApiResponse<List<User>>> getConsumers() {
        return ResponseEntity.ok(ApiResponse.success(userRepository.findByRole("BUYER")));
    }

    // ---------------- FETCH CROPS ----------------
    @GetMapping("/crops")
    public ResponseEntity<ApiResponse<List<Crop>>> getCrops() {
        return ResponseEntity.ok(ApiResponse.success(cropRepository.findAll()));
    }

    @PutMapping("/users/{id}/block")
    @CacheEvict(value = "adminStats", allEntries = true)
    public ResponseEntity<ApiResponse<?>> block(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.success("User blocked", adminService.blockUser(id)));
    }

    @PutMapping("/users/{id}/unblock")
    @CacheEvict(value = "adminStats", allEntries = true)
    public ResponseEntity<ApiResponse<?>> unblock(@PathVariable String id) {
        return ResponseEntity.ok(ApiResponse.success("User unblocked", adminService.unblockUser(id)));
    }

    @PutMapping("/users/{id}/role")
    @CacheEvict(value = "adminStats", allEntries = true)
    public ResponseEntity<ApiResponse<?>> changeRole(
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        return ResponseEntity
                .ok(ApiResponse.success("User role updated", adminService.changeUserRole(id, body.get("role"))));
    }
}