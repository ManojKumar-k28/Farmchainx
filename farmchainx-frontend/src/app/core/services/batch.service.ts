import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { ApiResponse } from './api.service';
import { environment } from '../../../environments/environment';

@Injectable({
    providedIn: 'root'
})
export class BatchService {
    private baseUrl = `${environment.apiUrl}/batches`;
    private publicUrl = `${environment.apiUrl}/public/crops/trace`;

    constructor(private http: HttpClient) { }

    getBatches(filters: { farmerId?: string, status?: string, distributorId?: string } = {}): Observable<any[]> {
        let params = new HttpParams();
        if (filters.farmerId) params = params.set('farmerId', filters.farmerId);
        if (filters.status) params = params.set('status', filters.status);
        if (filters.distributorId) params = params.set('distributorId', filters.distributorId);

        return this.http.get<ApiResponse<any[]>>(this.baseUrl, { params }).pipe(
            map(res => res.data)
        );
    }

    getBatch(batchId: string): Observable<any> {
        return this.http.get<ApiResponse<any>>(`${this.baseUrl}/${batchId}`).pipe(
            map(res => res.data)
        );
    }

    getCropsForBatch(batchId: string): Observable<any[]> {
        return this.http.get<ApiResponse<any[]>>(`${this.baseUrl}/${batchId}/crops`).pipe(
            map(res => res.data)
        );
    }

    approveBatch(batchId: string, distributorId: string): Observable<any> {
        const params = new HttpParams().set('distributorId', distributorId);
        return this.http.put<ApiResponse<any>>(`${this.baseUrl}/${batchId}/approve`, {}, { params });
    }

    rejectBatch(batchId: string, distributorId: string, reason: string): Observable<any> {
        const params = new HttpParams().set('distributorId', distributorId);
        return this.http.put<ApiResponse<any>>(`${this.baseUrl}/${batchId}/reject`, { reason }, { params });
    }

    updateStatus(batchId: string, status: string, userId: string, extra: any = {}): Observable<any> {
        const body = { status, userId, ...extra };
        return this.http.patch<ApiResponse<any>>(`${this.baseUrl}/${batchId}/status`, body);
    }

    splitBatch(batchId: string, quantity: number, userId: string): Observable<any> {
        return this.http.post<ApiResponse<any>>(`${this.baseUrl}/${batchId}/split`, { quantity, userId });
    }

    mergeBatches(targetBatchId: string, sourceBatchIds: string[], userId: string): Observable<any> {
        return this.http.post<ApiResponse<any>>(`${this.baseUrl}/${targetBatchId}/merge`, { sourceBatchIds, userId });
    }

    getBatchTrace(batchId: string): Observable<any> {
        return this.http.get<ApiResponse<any>>(`${this.publicUrl}/${batchId}`).pipe(
            map(res => res.data)
        );
    }
}
