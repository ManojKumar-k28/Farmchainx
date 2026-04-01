package com.FarmChainX.backend.Dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReportDto {
    private String role;
    private List<ChartData> charts;
    private Map<String, Object> keyMetrics;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChartData {
        private String id;
        private String title;
        private String type; // 'line', 'bar', 'pie', 'doughnut'
        private List<String> labels;
        private List<SeriesData> datasets;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SeriesData {
        private String label;
        private List<Double> data;
    }
}
