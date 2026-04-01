package com.FarmChainX.backend.Service;

import com.FarmChainX.backend.Model.Crop;
import com.FarmChainX.backend.Model.CropQuality;
import com.FarmChainX.backend.Repository.CropQualityRepository;
import com.FarmChainX.backend.Repository.CropRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class QualityEvaluationServiceTest {

    @Mock
    private CropQualityRepository qualityRepository;

    @Mock
    private CropRepository cropRepository;

    @InjectMocks
    private QualityEvaluationService qualityEvaluationService;

    private Crop sampleCrop;

    @BeforeEach
    void setUp() {
        sampleCrop = new Crop();
        sampleCrop.setCropId(1L);
        sampleCrop.setCropType("Grain");
        sampleCrop.setCropImageUrl("http://example.com/image.jpg");
    }

    @Test
    void testEvaluateCrop_NewQualityRecord() {
        // Arrange
        when(cropRepository.findById(1L)).thenReturn(Optional.of(sampleCrop));
        when(qualityRepository.findByCropId(1L)).thenReturn(Optional.empty());
        when(qualityRepository.save(any(CropQuality.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        CropQuality result = qualityEvaluationService.evaluateCrop(
                1L, 90.0, 80.0, 13.0, 5.0, 2.0, 100.0, 95.0, "Cold"
        );

        // Assert
        assertNotNull(result);
        assertEquals(1L, result.getCropId());
        assertTrue(result.getFinalQualityScore() > 90.0); // Should be very high
        assertEquals("Grade A+ (Export Premium)", result.getQualityGrade());
        assertNull(result.getId()); // No ID since it's "new" in this mock

        verify(qualityRepository).save(any(CropQuality.class));
        verify(cropRepository).save(sampleCrop);
    }

    @Test
    void testEvaluateCrop_UpdateExistingQualityRecord() {
        // Arrange
        CropQuality existingQuality = new CropQuality();
        existingQuality.setId(50L);
        existingQuality.setCropId(1L);

        when(cropRepository.findById(1L)).thenReturn(Optional.of(sampleCrop));
        when(qualityRepository.findByCropId(1L)).thenReturn(Optional.of(existingQuality));
        when(qualityRepository.save(any(CropQuality.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        CropQuality result = qualityEvaluationService.evaluateCrop(
                1L, 50.0, 50.0, 50.0, 50.0, 50.0, 50.0, 50.0, "Ambient"
        );

        // Assert
        assertNotNull(result);
        assertEquals(50L, result.getId()); // Should preserve the existing ID for update
        verify(qualityRepository).save(argThat(q -> q.getId().equals(50L)));
    }

    @Test
    void testMoistureLogic_Grain() {
        // Arrange
        sampleCrop.setCropType("Grain"); // Ideal is 13%
        when(cropRepository.findById(1L)).thenReturn(Optional.of(sampleCrop));
        when(qualityRepository.findByCropId(1L)).thenReturn(Optional.empty());
        when(qualityRepository.save(any(CropQuality.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        CropQuality result = qualityEvaluationService.evaluateCrop(
                1L, 100.0, 100.0, 13.0, 0.0, 0.0, 100.0, 100.0, "Ambient"
        );

        // Assert
        assertEquals(100.0, result.getMoistureOptimalityScore());
    }

    @Test
    void testMoistureLogic_Vegetable() {
        // Arrange
        sampleCrop.setCropType("Vegetable"); // Ideal is 90%
        when(cropRepository.findById(1L)).thenReturn(Optional.of(sampleCrop));
        when(qualityRepository.findByCropId(1L)).thenReturn(Optional.empty());
        when(qualityRepository.save(any(CropQuality.class))).thenAnswer(invocation -> invocation.getArgument(0));

        // Act
        CropQuality result = qualityEvaluationService.evaluateCrop(
                1L, 100.0, 100.0, 90.0, 0.0, 0.0, 100.0, 100.0, "Ambient"
        );

        // Assert
        assertEquals(100.0, result.getMoistureOptimalityScore());
    }
}
