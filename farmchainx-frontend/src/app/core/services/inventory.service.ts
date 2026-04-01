import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { tap, map, Observable, of } from 'rxjs';
import { toObservable } from '@angular/core/rxjs-interop';

export interface Crop {
    cropId: number;
    cropName: string;
    cropType: string;
    quantity: number;
    price: number;
    status: string;
    location?: string;
    image?: string;
    batchId?: string;
    listed?: boolean;
    totalDuration?: number;
    daysRemaining?: number;
    expectedHarvestDate?: string;
    sowDate?: string;
}

@Injectable({
    providedIn: 'root'
})
export class InventoryService {
    private http = inject(HttpClient);
    
    private _crops = signal<Crop[]>([]);
    public readonly crops = this._crops.asReadonly();
    public readonly loading = signal<boolean>(false);
    
    public readonly totalCropsCount = computed(() => this._crops().length);
    public readonly liveListingsCount = computed(() => this._crops().filter(c => c.listed).length);
    public readonly harvestedCropsCount = computed(() => this._crops().filter(c => c.status === 'HARVESTED').length);
    
    fetchFarmerCrops(farmerId: string) {
        this.loading.set(true);
        return this.http.get<any>(`${environment.apiUrl}/crops?farmerId=${farmerId}`).pipe(
            tap(res => {
                const data = Array.isArray(res) ? res : res?.data || [];
                const processed = data.map((c: any) => ({
                    ...c,
                    image: this.getImageUrl(c)
                }));
                this._crops.set(processed);
                this.loading.set(false);
            })
        );
    }

    // --- Backward Compatibility & Helper Methods ---

    getCrops(): Observable<Crop[]> {
        return toObservable(this.crops);
    }

    searchCrops(query: string): Observable<Crop[]> {
        return this.http.get<any>(`${environment.apiUrl}/crops/search?q=${query}`).pipe(
            map(res => Array.isArray(res) ? res : res?.data || [])
        );
    }

    updateStock(cropId: number, quantity: number): Observable<boolean> {
        return this.http.post<any>(`${environment.apiUrl}/crops/${cropId}/update-stock`, { quantity }).pipe(
            map(() => true),
            tap(() => this.refreshCropsIfPossible())
        );
    }

    private refreshCropsIfPossible() {
        // Implementation for global refresh if needed
    }

    addCrop(formData: FormData) {
        return this.http.post<any>(`${environment.apiUrl}/crops/with-image`, formData);
    }

    updateCrop(cropId: number, formData: FormData) {
        return this.http.put<any>(`${environment.apiUrl}/crops/with-image/${cropId}`, formData);
    }

    deleteCrop(cropId: number) {
        return this.http.delete(`${environment.apiUrl}/crops/${cropId}`).pipe(
            tap(() => this._crops.update(prev => prev.filter(c => c.cropId !== cropId)))
        );
    }

    private getImageUrl(crop: any): string {
        const imgPath = crop?.cropImageUrl || crop?.imagePath;
        if (!imgPath) return 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&q=80&w=800';
        if (imgPath.startsWith('http')) return imgPath;
        const base = environment.apiUrl.split('/api/')[0];
        return `${base}${encodeURI(imgPath.startsWith('/') ? imgPath : `/${imgPath}`)}`;
    }
}
