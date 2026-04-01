package com.FarmChainX.backend.Controller;

import com.FarmChainX.backend.Model.CropQuality;
import com.FarmChainX.backend.Service.QualityEvaluationService;
import com.FarmChainX.backend.Service.ReportExportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/quality")
@RequiredArgsConstructor
public class QualityController {

    private final QualityEvaluationService evaluationService;
    private final ReportExportService exportService;

    @PostMapping("/evaluate/{cropId}")
    public ResponseEntity<CropQuality> evaluateCrop(
            @PathVariable Long cropId,
            @RequestParam Double freshness,
            @RequestParam Double size,
            @RequestParam Double moisture,
            @RequestParam Double damage,
            @RequestParam(required = false, defaultValue = "0.0") Double pestLevel,
            @RequestParam(required = false, defaultValue = "100.0") Double organicLevel,
            @RequestParam(required = false, defaultValue = "80.0") Double nutrition,
            @RequestParam(required = false, defaultValue = "Ambient") String storage) {

        CropQuality result = evaluationService.evaluateCrop(cropId, freshness, size, moisture, damage,
                pestLevel, organicLevel, nutrition, storage);
        return ResponseEntity.ok(result);
    }

    @GetMapping("/export/pdf/{cropId}")
    public ResponseEntity<byte[]> exportPdf(@PathVariable Long cropId) {
        try {
            byte[] pdfBytes = exportService.generatePdfReport(cropId);
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_PDF);
            headers.setContentDispositionFormData("attachment", "Crop_Report_" + cropId + ".pdf");
            return new ResponseEntity<>(pdfBytes, headers, HttpStatus.OK);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }

    @GetMapping("/export/excel/{cropId}")
    public ResponseEntity<byte[]> exportExcel(@PathVariable Long cropId) {
        try {
            byte[] excelBytes = exportService.generateExcelReport(cropId);
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(
                    MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
            headers.setContentDispositionFormData("attachment", "Crop_Report_" + cropId + ".xlsx");
            return new ResponseEntity<>(excelBytes, headers, HttpStatus.OK);
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).build();
        }
    }
}
