package com.FarmChainX.backend.Service;

import com.FarmChainX.backend.Model.Crop;
import com.FarmChainX.backend.Model.CropQuality;
import com.FarmChainX.backend.Repository.CropQualityRepository;
import com.FarmChainX.backend.Repository.CropRepository;
import com.itextpdf.text.Document;
import com.itextpdf.text.Element;
import com.itextpdf.text.Paragraph;
import com.itextpdf.text.BaseColor;
import com.itextpdf.text.FontFactory;
import com.itextpdf.text.pdf.PdfPTable;
import com.itextpdf.text.pdf.PdfWriter;
import com.itextpdf.text.Font;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;

@Service
@RequiredArgsConstructor
public class ReportExportService {

    private final CropRepository cropRepository;
    private final CropQualityRepository qualityRepository;

    public byte[] generatePdfReport(Long cropId) throws Exception {
        Crop crop = cropRepository.findById(cropId)
                .orElseThrow(() -> new RuntimeException("Crop not found"));
        CropQuality quality = qualityRepository.findByCropId(cropId)
                .orElseThrow(() -> new RuntimeException("Quality results not found"));

        Document document = new Document();
        ByteArrayOutputStream out = new ByteArrayOutputStream();

        PdfWriter.getInstance(document, out);
        document.open();

        // Add Header
        Font headerFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, BaseColor.DARK_GRAY);
        Paragraph header = new Paragraph("Crop Quality Report for " + crop.getCropName(), headerFont);
        header.setAlignment(Element.ALIGN_CENTER);
        document.add(header);
        document.add(new Paragraph("\n"));

        // Farmer Info Table
        PdfPTable infoTable = new PdfPTable(2);
        infoTable.setWidthPercentage(100);

        infoTable.addCell("Farmer ID:");
        infoTable.addCell(crop.getFarmerId());

        infoTable.addCell("Farmer Name:");
        infoTable.addCell("N.A."); // This would be fetched from User table

        infoTable.addCell("Quantity:");
        infoTable.addCell(crop.getQuantity());

        infoTable.addCell("Location:");
        infoTable.addCell(crop.getLocation());

        document.add(infoTable);
        document.add(new Paragraph("\n"));

        // Score Info Table
        PdfPTable scoreTable = new PdfPTable(2);
        scoreTable.setWidthPercentage(100);

        scoreTable.addCell("Quality Score:");
        scoreTable.addCell(String.format("%.2f %%", quality.getFinalQualityScore()));

        scoreTable.addCell("Quality Grade:");
        scoreTable.addCell(quality.getQualityGrade());

        scoreTable.addCell("Evaluated At:");
        scoreTable.addCell(quality.getEvaluatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));

        document.add(scoreTable);
        document.add(new Paragraph("\n"));

        // Parameter Breakdown
        PdfPTable breakdownTable = new PdfPTable(2);
        breakdownTable.setWidthPercentage(100);

        breakdownTable.addCell("Freshness Score:");
        breakdownTable.addCell(String.valueOf(quality.getFreshnessScore()));

        breakdownTable.addCell("Size Score:");
        breakdownTable.addCell(String.valueOf(quality.getSizeScore()));

        breakdownTable.addCell("Color Accuracy Score:");
        breakdownTable.addCell(String.valueOf(quality.getColorAccuracyScore()));

        breakdownTable.addCell("Moisture Level Score:");
        breakdownTable.addCell(String.valueOf(quality.getMoistureLevelScore()));

        breakdownTable.addCell("Damage Score:");
        breakdownTable.addCell(String.valueOf(quality.getDamageScore()));

        document.add(new Paragraph("Quality Parameters Breakdown:", FontFactory.getFont(FontFactory.HELVETICA_BOLD)));
        document.add(breakdownTable);

        document.close();
        return out.toByteArray();
    }

    public byte[] generateExcelReport(Long cropId) throws Exception {
        Crop crop = cropRepository.findById(cropId)
                .orElseThrow(() -> new RuntimeException("Crop not found"));
        CropQuality quality = qualityRepository.findByCropId(cropId)
                .orElseThrow(() -> new RuntimeException("Quality results not found"));

        Workbook workbook = new XSSFWorkbook();
        Sheet sheet = workbook.createSheet("Crop Report");

        String[] headers = { "Field", "Value" };
        Row headerRow = sheet.createRow(0);
        for (int i = 0; i < headers.length; i++) {
            Cell cell = headerRow.createCell(i);
            cell.setCellValue(headers[i]);
        }

        int rowIdx = 1;
        createRow(sheet, rowIdx++, "Farmer ID", crop.getFarmerId());
        createRow(sheet, rowIdx++, "Crop Name", crop.getCropName());
        createRow(sheet, rowIdx++, "Location", crop.getLocation());
        createRow(sheet, rowIdx++, "Quality Score", String.format("%.2f %%", quality.getFinalQualityScore()));
        createRow(sheet, rowIdx++, "Quality Grade", quality.getQualityGrade());
        createRow(sheet, rowIdx++, "Evaluated At",
                quality.getEvaluatedAt().format(DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss")));

        ByteArrayOutputStream out = new ByteArrayOutputStream();
        workbook.write(out);
        workbook.close();
        return out.toByteArray();
    }

    private void createRow(Sheet sheet, int rowIdx, String field, String value) {
        Row row = sheet.createRow(rowIdx);
        row.createCell(0).setCellValue(field);
        row.createCell(1).setCellValue(value);
    }
}
