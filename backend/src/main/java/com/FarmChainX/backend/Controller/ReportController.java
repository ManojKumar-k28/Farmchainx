package com.FarmChainX.backend.Controller;

import com.FarmChainX.backend.Dto.ReportDto;
import com.FarmChainX.backend.Service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/reports", "/api/v1/reports"})
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/farmer/{farmerId}")
    public ResponseEntity<ReportDto> getFarmerReport(@PathVariable String farmerId) {
        return ResponseEntity.ok(reportService.getFarmerReport(farmerId));
    }

    @GetMapping("/consumer/{consumerId}")
    public ResponseEntity<ReportDto> getConsumerReport(@PathVariable String consumerId) {
        return ResponseEntity.ok(reportService.getConsumerReport(consumerId));
    }

    @GetMapping("/distributor/{distributorId}")
    public ResponseEntity<ReportDto> getDistributorReport(@PathVariable String distributorId) {
        return ResponseEntity.ok(reportService.getDistributorReport(distributorId));
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ReportDto> getAdminReport() {
        return ResponseEntity.ok(reportService.getAdminReport());
    }
}
