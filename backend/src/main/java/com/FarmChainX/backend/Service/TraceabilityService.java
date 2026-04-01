package com.FarmChainX.backend.Service;

import com.FarmChainX.backend.Model.BatchRecord;
import com.FarmChainX.backend.Model.BatchTrace;
import com.FarmChainX.backend.Repository.BatchTraceRepository;
import com.FarmChainX.backend.Repository.CropRepository;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class TraceabilityService {

    private final BatchTraceRepository batchTraceRepository;
    private final CropRepository cropRepository;

    public TraceabilityService(BatchTraceRepository batchTraceRepository, CropRepository cropRepository) {
        this.batchTraceRepository = batchTraceRepository;
        this.cropRepository = cropRepository;
    }

    @Async
    public void recordTraceAsync(BatchRecord batch, String status, String userId) {
        BatchTrace trace = new BatchTrace();
        trace.setBatchId(batch.getBatchId());
        trace.setFarmerId(batch.getFarmerId());
        trace.setStatus(status);
        trace.setChangedBy(userId);

        // Optimized lookup
        cropRepository.findByBatchId(batch.getBatchId()).stream()
                .findFirst()
                .ifPresent(c -> trace.setLocation(c.getLocation()));

        trace.setTimestamp(LocalDateTime.now());
        batchTraceRepository.save(trace);
    }

    public java.util.List<com.FarmChainX.backend.Model.BatchTrace> getBatchTrace(String batchId) {
        return batchTraceRepository.findByBatchIdOrderByTimestampAsc(batchId);
    }
}
