package com.FarmChainX.backend.Service;

import com.FarmChainX.backend.Dto.ReportDto;
import com.FarmChainX.backend.Model.*;
import com.FarmChainX.backend.Repository.*;
import com.FarmChainX.backend.enums.OrderStatus;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final CropRepository cropRepository;
    private final CropQualityRepository cropQualityRepository;

    public ReportDto getFarmerReport(String farmerId) {
        List<Order> orders = orderRepository.findByFarmerId(farmerId);
        List<Crop> farmerCrops = cropRepository.findByFarmerId(farmerId);
        
        // Pre-build crop name map for efficiency
        Map<String, String> batchCropNameMap = new HashMap<>();
        for (Crop c : farmerCrops) {
            batchCropNameMap.put(c.getBatchId(), c.getCropName());
        }

        // Earnings over time
        Map<String, Double> revenueByMonth = new TreeMap<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM yyyy");
        
        for (Order order : orders) {
            if (order.getCreatedAt() != null) {
                String month = order.getCreatedAt().format(formatter);
                revenueByMonth.put(month, revenueByMonth.getOrDefault(month, 0.0) + (order.getFarmerProfit() != null ? order.getFarmerProfit() : 0.0));
            }
        }

        ReportDto.ChartData revenueChart = ReportDto.ChartData.builder()
                .id("revenue")
                .title("Monthly Earnings (Farmer Profit)")
                .type("line")
                .labels(new ArrayList<>(revenueByMonth.keySet()))
                .datasets(List.of(ReportDto.SeriesData.builder()
                        .label("Earnings (₹)")
                        .data(new ArrayList<>(revenueByMonth.values()))
                        .build()))
                .build();

        // Quality Trends
        Map<String, Long> qualityDistribution = new HashMap<>();
        Set<Long> cropIds = farmerCrops.stream().map(Crop::getCropId).collect(Collectors.toSet());
        List<CropQuality> cropQualities = cropQualityRepository.findByCropIdIn(cropIds);
        Map<Long, CropQuality> cropQualityMap = cropQualities.stream()
                .collect(Collectors.toMap(CropQuality::getCropId, cq -> cq, (a, b) -> a));

        for (Crop crop : farmerCrops) {
            CropQuality quality = cropQualityMap.get(crop.getCropId());
            String grade = (quality != null && quality.getQualityGrade() != null) ? quality.getQualityGrade() : "Pending";
            qualityDistribution.put(grade, qualityDistribution.getOrDefault(grade, 0L) + 1);
        }

        ReportDto.ChartData qualityChart = ReportDto.ChartData.builder()
                .id("quality")
                .title("Crop Quality Distribution")
                .type("doughnut")
                .labels(new ArrayList<>(qualityDistribution.keySet()))
                .datasets(List.of(ReportDto.SeriesData.builder()
                        .label("Number of Crops")
                        .data(qualityDistribution.values().stream().map(Long::doubleValue).collect(Collectors.toList()))
                        .build()))
                .build();

        // Profitability By Crop
        Map<String, Double> profitByCrop = new HashMap<>();
        for (Order order : orders) {
            String cName = batchCropNameMap.getOrDefault(order.getBatchId(), "Standard Batch");
            profitByCrop.put(cName, profitByCrop.getOrDefault(cName, 0.0) + (order.getFarmerProfit() != null ? order.getFarmerProfit() : 0.0));
        }
        
        ReportDto.ChartData profitChart = ReportDto.ChartData.builder()
                .id("crop_profit")
                .title("Profit by Crop (₹)")
                .type("bar")
                .labels(new ArrayList<>(profitByCrop.keySet()))
                .datasets(List.of(ReportDto.SeriesData.builder()
                        .label("Total Profit")
                        .data(new ArrayList<>(profitByCrop.values()))
                        .build()))
                .build();

        Map<String, Object> metrics = new HashMap<>();
        double totalRev = orders.stream().mapToDouble(o -> o.getFarmerProfit() != null ? o.getFarmerProfit() : 0.0).sum();
        metrics.put("totalRevenue", totalRev);
        metrics.put("totalOrders", orders.size());
        metrics.put("activeCrops", (long) farmerCrops.size());
        metrics.put("avgProfitPerSale", orders.isEmpty() ? 0.0 : totalRev / orders.size());

        return ReportDto.builder()
                .role("FARMER")
                .charts(List.of(revenueChart, profitChart, qualityChart))
                .keyMetrics(metrics)
                .build();
    }

    public ReportDto getConsumerReport(String consumerId) {
        List<Order> orders = orderRepository.findByConsumerIdOrderByCreatedAtDesc(consumerId);
        
        Set<String> batchIds = orders.stream()
                .map(Order::getBatchId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        
        Map<String, String> batchCropNameMap = new HashMap<>();
        if (!batchIds.isEmpty()) {
            List<Crop> cropsInOrders = cropRepository.findByBatchIdIn(batchIds);
            batchCropNameMap = cropsInOrders.stream()
                .collect(Collectors.toMap(Crop::getBatchId, Crop::getCropName, (existing, replacement) -> existing));
        }

        Map<String, Double> spendingByMonth = new TreeMap<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM yyyy");
        
        for (Order order : orders) {
            if (order.getCreatedAt() != null) {
                String month = order.getCreatedAt().format(formatter);
                spendingByMonth.put(month, spendingByMonth.getOrDefault(month, 0.0) + (order.getTotalAmount() != null ? order.getTotalAmount() : 0.0));
            }
        }

        ReportDto.ChartData spendingChart = ReportDto.ChartData.builder()
                .id("spending")
                .title("Monthly Spending")
                .type("bar")
                .labels(new ArrayList<>(spendingByMonth.keySet()))
                .datasets(List.of(ReportDto.SeriesData.builder()
                        .label("Spent (₹)")
                        .data(new ArrayList<>(spendingByMonth.values()))
                        .build()))
                .build();

        Map<String, Long> categoryCount = new HashMap<>();
        for (Order order : orders) {
            String cName = batchCropNameMap.getOrDefault(order.getBatchId(), "Produce");
            categoryCount.put(cName, categoryCount.getOrDefault(cName, 0L) + 1);
        }

        ReportDto.ChartData categoryChart = ReportDto.ChartData.builder()
                .id("categories")
                .title("Purchase Categories")
                .type("pie")
                .labels(new ArrayList<>(categoryCount.keySet()))
                .datasets(List.of(ReportDto.SeriesData.builder()
                        .label("Orders")
                        .data(categoryCount.values().stream().map(Long::doubleValue).collect(Collectors.toList()))
                        .build()))
                .build();

        Map<String, Object> metrics = new HashMap<>();
        metrics.put("totalSpent", orders.stream().mapToDouble(o -> o.getTotalAmount() != null ? o.getTotalAmount() : 0.0).sum());
        metrics.put("orderCount", orders.size());
        metrics.put("lastOrderDate", orders.isEmpty() ? null : orders.get(0).getCreatedAt());

        return ReportDto.builder()
                .role("CONSUMER")
                .charts(List.of(spendingChart, categoryChart))
                .keyMetrics(metrics)
                .build();
    }

    public ReportDto getDistributorReport(String distributorId) {
        List<Order> orders = orderRepository.findByDistributorId(distributorId);

        // 1. Monthly Commission (Line)
        Map<String, Double> profitByMonth = new TreeMap<>();
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM yyyy");
        for (Order order : orders) {
            if (order.getCreatedAt() != null) {
                String month = order.getCreatedAt().format(formatter);
                profitByMonth.put(month, profitByMonth.getOrDefault(month, 0.0) + (order.getDistributorProfit() != null ? order.getDistributorProfit() : 0.0));
            }
        }

        ReportDto.ChartData monthlyChart = ReportDto.ChartData.builder()
                .id("dist_profit")
                .title("Monthly Commission Growth")
                .type("line")
                .labels(new ArrayList<>(profitByMonth.keySet()))
                .datasets(List.of(ReportDto.SeriesData.builder()
                        .label("Commission (₹)")
                        .data(new ArrayList<>(profitByMonth.values()))
                        .build()))
                .build();

        // 2. Earnings by Crop (Bar)
        Set<String> batchIds = orders.stream().map(Order::getBatchId).filter(Objects::nonNull).collect(Collectors.toSet());
        Map<String, String> batchToCropMap = new HashMap<>();
        if (!batchIds.isEmpty()) {
            batchToCropMap = cropRepository.findByBatchIdIn(batchIds).stream()
                .collect(Collectors.toMap(Crop::getBatchId, Crop::getCropName, (a, b) -> a));
        }

        Map<String, Double> earningsByCrop = new HashMap<>();
        for (Order order : orders) {
            String crop = batchToCropMap.getOrDefault(order.getBatchId(), "Other");
            earningsByCrop.put(crop, earningsByCrop.getOrDefault(crop, 0.0) + (order.getDistributorProfit() != null ? order.getDistributorProfit() : 0.0));
        }

        ReportDto.ChartData cropEarningsChart = ReportDto.ChartData.builder()
                .id("crop_commission")
                .title("Commission by Crop Type")
                .type("bar")
                .labels(new ArrayList<>(earningsByCrop.keySet()))
                .datasets(List.of(ReportDto.SeriesData.builder()
                        .label("Earnings (₹)")
                        .data(new ArrayList<>(earningsByCrop.values()))
                        .build()))
                .build();

        // 3. Delivery Status Distribution (Pie)
        Map<String, Long> statusDistribution = new HashMap<>();
        for (Order order : orders) {
            String status = (order.getStatus() != null) ? order.getStatus().name() : "UNKNOWN";
            statusDistribution.put(status, statusDistribution.getOrDefault(status, 0L) + 1);
        }

        ReportDto.ChartData statusChart = ReportDto.ChartData.builder()
                .id("delivery_status")
                .title("Delivery Channel Health")
                .type("pie")
                .labels(new ArrayList<>(statusDistribution.keySet()))
                .datasets(List.of(ReportDto.SeriesData.builder()
                        .label("Orders")
                        .data(statusDistribution.values().stream().map(Long::doubleValue).collect(Collectors.toList()))
                        .build()))
                .build();

        Map<String, Object> metrics = new HashMap<>();
        double totalProfit = orders.stream().mapToDouble(o -> o.getDistributorProfit() != null ? o.getDistributorProfit() : 0.0).sum();
        metrics.put("distributorProfit", totalProfit);
        metrics.put("totalHandled", orders.size());
        metrics.put("successRate", orders.isEmpty() ? 0.0 : (double) orders.stream().filter(o -> "DELIVERED".equals(o.getStatus()) || "COMPLETED".equals(o.getStatus())).count() / orders.size() * 100);

        return ReportDto.builder()
                .role("DISTRIBUTOR")
                .charts(List.of(monthlyChart, cropEarningsChart, statusChart))
                .keyMetrics(metrics)
                .build();
    }

    public ReportDto getAdminReport() {
        long userCount = userRepository.count();
        long adminCount = userRepository.countByRole("ADMIN");
        long cropCount = cropRepository.count();

        List<Order> allOrders = orderRepository.findAll();
        List<User> allUsers = userRepository.findAll();

        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("MMM yyyy");

        // 1. User Registration Trend (Line)
        Map<String, Long> userTrend = new TreeMap<>();
        for (User user : allUsers) {
            LocalDateTime created = user.getCreatedAt();
            if (created != null) {
                String month = created.format(formatter);
                userTrend.put(month, userTrend.getOrDefault(month, 0L) + 1);
            }
        }

        ReportDto.ChartData userTrendChart = ReportDto.ChartData.builder()
                .id("user_trend")
                .title("New Users Over Time")
                .type("line")
                .labels(new ArrayList<>(userTrend.keySet()))
                .datasets(List.of(ReportDto.SeriesData.builder()
                        .label("Users Joined")
                        .data(userTrend.values().stream().map(Long::doubleValue).collect(Collectors.toList()))
                        .build()))
                .build();

        // 2. Role Distribution (Doughnut)
        Map<String, Long> roleDistribution = new HashMap<>();
        for (User user : allUsers) {
            String role = (user.getRole() != null) ? user.getRole().toUpperCase() : "CONSUMER";
            roleDistribution.put(role, roleDistribution.getOrDefault(role, 0L) + 1);
        }

        ReportDto.ChartData roleChart = ReportDto.ChartData.builder()
                .id("role_distribution")
                .title("User Demographics")
                .type("doughnut")
                .labels(new ArrayList<>(roleDistribution.keySet()))
                .datasets(List.of(ReportDto.SeriesData.builder()
                        .label("Users")
                        .data(roleDistribution.values().stream().map(Long::doubleValue).collect(Collectors.toList()))
                        .build()))
                .build();

        // 3. Platform Revenue (Line)
        Map<String, Double> revenueTrend = new TreeMap<>();
        for (Order order : allOrders) {
            LocalDateTime created = order.getCreatedAt();
            if (created != null) {
                String month = created.format(formatter);
                double platformFee = (order.getTotalAmount() != null) ? order.getTotalAmount() * 0.05 : 0.0;
                revenueTrend.put(month, revenueTrend.getOrDefault(month, 0.0) + platformFee);
            }
        }

        ReportDto.ChartData revenueChart = ReportDto.ChartData.builder()
                .id("financial_performance")
                .title("Platform Revenue Trend (₹)")
                .type("line")
                .labels(new ArrayList<>(revenueTrend.keySet()))
                .datasets(List.of(ReportDto.SeriesData.builder()
                        .label("Revenue")
                        .data(new ArrayList<>(revenueTrend.values()))
                        .build()))
                .build();

        // 4. Peak Sales by Crop (Bar)
        Map<String, Double> cropSales = new HashMap<>();
        for (Order order : allOrders) {
            String key = (order.getBatchId() != null) ? order.getBatchId() : "Other";
            cropSales.put(key, cropSales.getOrDefault(key, 0.0) + (order.getQuantity() != null ? order.getQuantity() : 0.0));
        }

        List<String> topCrops = cropSales.entrySet().stream()
                .sorted(Map.Entry.<String, Double>comparingByValue().reversed())
                .limit(5)
                .map(Map.Entry::getKey)
                .collect(Collectors.toList());

        ReportDto.ChartData peakSalesChart = ReportDto.ChartData.builder()
                .id("peak_sales")
                .title("Peak Crop Sales (kg)")
                .type("bar")
                .labels(topCrops)
                .datasets(List.of(ReportDto.SeriesData.builder()
                        .label("Volume")
                        .data(topCrops.stream().map(cropSales::get).collect(Collectors.toList()))
                        .build()))
                .build();

        Map<String, Object> metrics = new HashMap<>();
        metrics.put("userCount", userCount);
        metrics.put("adminCount", adminCount);
        metrics.put("cropCount", cropCount);

        return ReportDto.builder()
                .role("ADMIN")
                .charts(List.of(userTrendChart, roleChart, revenueChart, peakSalesChart))
                .keyMetrics(metrics)
                .build();
    }
}
