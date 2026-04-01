import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from './api.service';

@Injectable({
    providedIn: 'root'
})
export class QualityService {
    private readonly API_URL = `${environment.apiUrl}/quality`;

    constructor(private http: HttpClient) { }

    async evaluateCrop(cropId: number, freshness: number, size: number, moisture: number, damage: number,
        pestLevel: number = 0, organicLevel: number = 100, nutrition: number = 80, storage: string = 'Ambient'): Promise<any> {
        const params = { freshness, size, moisture, damage, pestLevel, organicLevel, nutrition, storage };
        const res = await firstValueFrom(
            this.http.post<any>(`${this.API_URL}/evaluate/${cropId}`, null, { params })
        );
        return res;
    }

    exportPdf(cropId: number) {
        window.open(`${this.API_URL}/export/pdf/${cropId}`, '_blank');
    }

    exportExcel(cropId: number) {
        window.open(`${this.API_URL}/export/excel/${cropId}`, '_blank');
    }
}
