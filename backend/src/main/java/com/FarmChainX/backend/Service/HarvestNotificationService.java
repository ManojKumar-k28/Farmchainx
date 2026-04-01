package com.FarmChainX.backend.Service;

import com.FarmChainX.backend.Model.Crop;
import com.FarmChainX.backend.Repository.CropRepository;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class HarvestNotificationService {

    private final CropRepository cropRepository;
    private final NotificationEventService notificationEventService;

    public HarvestNotificationService(CropRepository cropRepository, NotificationEventService notificationEventService) {
        this.cropRepository = cropRepository;
        this.notificationEventService = notificationEventService;
    }

    /**
     * ✅ Automated Harvest Protocol
     * Checks daily at 8AM for any crops that are exactly 5 days away from harvest.
     * Triggers a push notification to the farmer for preparation.
     */
    @Scheduled(cron = "0 0 8 * * *") // Runs every day at 8 AM
    @Transactional(readOnly = true)
    public void executeHarvestCheckList() {
        System.out.println("🚜 Initiating daily harvest scan protocol...");
        List<Crop> activeCrops = cropRepository.findAll();
        LocalDate today = LocalDate.now();

        int notificationsSent = 0;

        for (Crop crop : activeCrops) {
            // Ignore if already harvested
            if ("HARVESTED".equalsIgnoreCase(crop.getStatus()) || "SOLD".equalsIgnoreCase(crop.getStatus())) {
                continue;
            }

            if (crop.getExpectedHarvestDate() == null || crop.getExpectedHarvestDate().isBlank()) continue;

            try {
                LocalDate harvestDate = LocalDate.parse(crop.getExpectedHarvestDate());
                long daysToHarvest = ChronoUnit.DAYS.between(today, harvestDate);

                // User Requirement: Notify 5 days before
                if (daysToHarvest == 5) {
                    notificationEventService.notifyUser(
                            crop.getFarmerId(),
                            "FARMER",
                            "Harvest Protocol Initiated 🌾",
                            "Your crop '" + crop.getCropName() + "' (Batch #" + crop.getBatchId() + ") is ready for cultivation in 5 days. Preparation is advised.",
                            "HARVEST_REMINDER",
                            crop.getCropId().toString()
                    );
                    notificationsSent++;
                }
            } catch (Exception e) {
                System.err.println("⚠️ Could not parse harvest date for crop " + crop.getCropId() + ": " + crop.getExpectedHarvestDate());
            }
        }
        
        System.out.println("✅ Harvest scan complete. Notifications sent: " + notificationsSent);
    }
}
