package com.FarmChainX.backend.Controller;

import com.FarmChainX.backend.Dto.ApiResponse;
import com.FarmChainX.backend.Model.WalletTransaction;
import com.FarmChainX.backend.Repository.WalletTransactionRepository;
import com.FarmChainX.backend.Service.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/wallet")
public class WalletController {

    @Autowired
    private WalletTransactionRepository walletTransactionRepository;

    @Autowired
    private OrderService orderService; // I'll add withdrawal logic to OrderService or a dedicated WalletService

    @GetMapping("/{userId}/history")
    public ResponseEntity<ApiResponse<List<WalletTransaction>>> getHistory(@PathVariable String userId) {
        return ResponseEntity
                .ok(ApiResponse.success(walletTransactionRepository.findByUserIdOrderByTimestampDesc(userId)));
    }

    @PostMapping("/{userId}/withdraw")
    public ResponseEntity<ApiResponse<String>> withdraw(@PathVariable String userId,
            @RequestBody Map<String, Double> payload) {
        Double amount = payload.get("amount");
        orderService.withdrawFunds(userId, amount);
        return ResponseEntity.ok(ApiResponse.success("Withdrawal successful", null));
    }
}
