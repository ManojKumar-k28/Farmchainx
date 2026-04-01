import { describe, it, expect, beforeEach, vi } from 'vitest';
import { QualityService } from './quality.service';
import { HttpClient } from '@angular/common/http';
import { of } from 'rxjs';

describe('QualityService', () => {
    let service: QualityService;
    let httpClientMock: any;

    beforeEach(() => {
        httpClientMock = {
            post: vi.fn(),
            get: vi.fn()
        };
        service = new QualityService(httpClientMock as unknown as HttpClient);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should call evaluateCrop with correct parameters', async () => {
        const mockResponse = { id: 1, finalQualityScore: 95 };
        httpClientMock.post.mockReturnValue(of(mockResponse));

        const result = await service.evaluateCrop(1, 90, 80, 13, 5);

        expect(httpClientMock.post).toHaveBeenCalledWith(
            expect.stringContaining('/quality/evaluate/1'),
            null,
            expect.objectContaining({
                params: {
                    freshness: 90,
                    size: 80,
                    moisture: 13,
                    damage: 5,
                    pestLevel: 0,
                    organicLevel: 100,
                    nutrition: 80,
                    storage: 'Ambient'
                }
            })
        );
        expect(result).toEqual(mockResponse);
    });

    it('should handle custom optional parameters in evaluateCrop', async () => {
        httpClientMock.post.mockReturnValue(of({}));

        await service.evaluateCrop(10, 70, 60, 15, 10, 5, 80, 90, 'Cold');

        expect(httpClientMock.post).toHaveBeenCalledWith(
            expect.stringContaining('/evaluate/10'),
            null,
            expect.objectContaining({
                params: expect.objectContaining({
                    pestLevel: 5,
                    organicLevel: 80,
                    nutrition: 90,
                    storage: 'Cold'
                })
            })
        );
    });
});
