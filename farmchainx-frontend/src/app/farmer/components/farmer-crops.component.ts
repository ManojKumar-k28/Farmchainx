import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { FileUploadService } from '../../core/services/file-upload.service';
import { environment } from '../../../environments/environment';
import { LanguageService } from '../../core/services/language.service';
import { CropTranslationPipe } from '../../core/pipes/crop-translation.pipe';

@Component({
  selector: 'app-farmer-crops',
  standalone: true,
  imports: [CommonModule, FormsModule, CropTranslationPipe],
  template: `
    <div class="min-h-screen bg-gray-50 p-4">
      <div class="max-w-6xl mx-auto">
        <!-- Header -->
        <div class="flex justify-between items-center mb-6">
          <h1 class="text-3xl font-bold text-gray-900">🌾 {{ t('active_crops') }}</h1>
          <button (click)="openAddModal()"
                  class="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition">
            + {{ t('new_harvest') }}
          </button>
        </div>

        <!-- Loading State -->
        <div *ngIf="loading" class="text-center py-8">
          <p class="text-gray-600">Loading crops...</p>
        </div>

        <!-- Error State -->
        <div *ngIf="error" class="mb-4 p-4 bg-red-100 border border-red-400 rounded text-red-700">
          ⚠️ {{ error }}
        </div>

        <!-- Crops Table -->
        <div *ngIf="!loading && crops.length > 0" class="bg-white rounded-lg shadow overflow-hidden">
          <table class="w-full">
            <thead class="bg-gray-100">
              <tr>
                <th class="px-6 py-3 text-left font-semibold">{{ t('quality_analysis') }} (Name)</th>
                <th class="px-6 py-3 text-left font-semibold">Type</th>
                <th class="px-6 py-3 text-left font-semibold">Quantity</th>
                <th class="px-6 py-3 text-left font-semibold">Price</th>
                <th class="px-6 py-3 text-left font-semibold">Status</th>
                <th class="px-6 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              <tr *ngFor="let crop of crops" class="border-t hover:bg-gray-50">
                <td class="px-6 py-4">{{ crop.cropName | translateCrop }}</td>
                <td class="px-6 py-4">{{ t(crop.cropType?.toLowerCase() || 'others') }}</td>
                <td class="px-6 py-4">{{ crop.quantity }}</td>
                <td class="px-6 py-4">₹{{ crop.price | number:'1.0-0' }}</td>
                <td class="px-6 py-4">
                  <span [ngClass]="getStatusBadgeClass(crop.status)"
                        class="px-3 py-1 rounded-full text-xs font-semibold">
                    {{ crop.status }}
                  </span>
                </td>
                <td class="px-6 py-4 text-right">
                  <button (click)="editCrop(crop)"
                          class="text-blue-600 hover:underline mr-3">
                    Edit
                  </button>
                  <button (click)="deleteCrop(crop.cropId)"
                          class="text-red-600 hover:underline">
                    Delete
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Empty State -->
        <div *ngIf="!loading && crops.length === 0"
             class="bg-white rounded-lg shadow p-8 text-center">
          <p class="text-gray-600 mb-4">{{ t('no_crops_found') }}</p>
          <button (click)="openAddModal()"
                  class="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition">
            {{ t('list_now') }}
          </button>
        </div>
      </div>
    </div>
  `
})
export class FarmerCropsComponent implements OnInit, OnDestroy {
  crops: any[] = [];
  loading = true;
  error = '';
  private destroy$ = new Subject<void>();

  constructor(
    private http: HttpClient,
    private fileUpload: FileUploadService,
    private router: Router,
    private langService: LanguageService
  ) { }

  t(key: string) {
    return this.langService.translate(key);
  }

  ngOnInit(): void {
    this.loadCrops();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadCrops(): void {
    this.loading = true;
    this.error = '';

    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const farmerId = user.userId || user.id;

    if (!farmerId) {
      this.error = 'User information not found. Please login again.';
      this.loading = false;
      return;
    }

    this.http.get<any>(`${environment.apiUrl}/crops?farmerId=${farmerId}`)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (res) => {
          const data = res?.data || (Array.isArray(res) ? res : []);
          this.crops = Array.isArray(data) ? data : [];
        },
        error: (err) => {
          console.error('Failed to load crops:', err);
          this.error = 'Failed to load crops. Please try again.';
          this.crops = [];
        },
        complete: () => {
          this.loading = false;
        }
      });
  }

  openAddModal(): void {
    this.router.navigate(['/farmer/add-crop']);
  }

  editCrop(crop: any): void {
    this.router.navigate(['/farmer/edit-crop', crop.cropId]);
  }

  deleteCrop(cropId: number): void {
    if (!confirm('Are you sure you want to delete this crop?')) return;
    this.http.delete(`${environment.apiUrl}/crops/${cropId}`)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => { this.crops = this.crops.filter(c => c.cropId !== cropId); },
        error: (err) => { console.error('Failed to delete crop:', err); this.error = 'Failed to delete crop.'; }
      });
  }

  getStatusBadgeClass(status: string): string {
    const s = status?.toUpperCase();
    switch (s) {
      case 'PLANTED': return 'bg-blue-100 text-blue-700';
      case 'HARVESTED': return 'bg-green-100 text-green-700';
      case 'SOLD': return 'bg-purple-100 text-purple-700';
      case 'GROWING': return 'bg-yellow-100 text-yellow-700';
      case 'READY_FOR_HARVEST': return 'bg-orange-100 text-orange-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  }
}
