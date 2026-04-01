import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { TracePreviewComponent } from '../trace-preview/trace-preview.component';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-batch-management',
  standalone: true,
  imports: [CommonModule, FormsModule, TracePreviewComponent],
  templateUrl: './batch-management.component.html'
})
export class BatchManagementComponent implements OnInit {

  @Input() user!: any;
  @Output() close = new EventEmitter<void>();
  @Output() updated = new EventEmitter<void>();

  apiBase = `${environment.apiUrl}/batches`;

  STATUS_OPTIONS = [
    'SOWED',
    'PLANTED',
    'GROWING',
    'READY_FOR_HARVEST',
    'HARVESTED',
    'LISTED',
    'SOLD'
  ];

  QUALITY_OPTIONS = ['A', 'B', 'C'];

  batches: any[] = [];
  batchCrops: Record<string, any[]> = {};

  expandedBatchId: string | null = null;

  // 🔥 SEPARATE LOADERS
  loadingCrops: Record<string, boolean> = {};
  loadingAction: Record<string, boolean> = {};
  processingHarvest = false;

  error = '';

  // 🔥 UI STATE (INITIALIZED PER BATCH)
  statusUpdate: Record<string, string> = {};
  qualityUpdate: Record<string, { grade: string; confidence: number | null }> = {};
  mergeTarget: Record<string, string> = {};

  // For Editing Individual Crops
  editingCropId: number | null = null;
  editForm = {
    cropName: '',
    quantity: '',
    price: 0,
    expectedHarvestDate: ''
  };

  constructor(
    private http: HttpClient,
    private auth: AuthService
  ) { }

  ngOnInit(): void {
    this.fetchBatches();
  }

  /* ---------------- FETCH ---------------- */

  fetchBatches(): void {
    const id = this.auth.currentUserId;
    if (!id) {
      console.error('❌ Cannot fetch batches: User ID is missing from AuthService', this.user);
      return;
    }

    this.error = '';
    console.log('🔍 Fetching batches for user:', id, 'Role:', this.user.role);

    // Use consolidated endpoint for filtering
    const url = `${this.apiBase}`;
    const params: any = {};
    const isFarmer = this.user.role?.toUpperCase() === 'FARMER';

    if (isFarmer) {
      params.farmerId = id;
    } else {
      params.status = 'pending';
    }

    this.http.get<any>(url, { params }).subscribe({
      next: res => {
        console.log('📦 Batches Raw Response:', res);

        // Parse ApiResponse format { success: true, data: [...] }
        const data = res?.data || (Array.isArray(res) ? res : []);
        this.batches = data;

        if (!Array.isArray(this.batches)) {
          console.error('❌ Expected array but got:', this.batches);
          this.batches = [];
          return;
        }

        console.log('📊 Loaded Batches:', this.batches.length);

        // 🔥 preload UI state
        this.batches.forEach(b => {
          if (!b) return;
          this.statusUpdate[b.batchId] = b.status;

          if (!this.qualityUpdate[b.batchId]) {
            this.qualityUpdate[b.batchId] = {
              grade: b.qualityGrade || '',
              confidence: b.avgQualityScore || null
            };
          }
        });
      },
      error: (err) => {
        console.error('❌ Error loading batches:', err);
        this.error = 'Failed to load batches.';
      }
    });
  }

  fetchCropsForBatch(batchId: string): void {
    this.loadingCrops[batchId] = true;
    console.log(`🔍 Fetching crops for batch: ${batchId}`);

    this.http.get<any>(`${this.apiBase}/${batchId}/crops`).subscribe({
      next: res => {
        console.log(`📦 Crops Response for ${batchId}:`, res);
        const data = res?.data || res || [];
        this.batchCrops[batchId] = Array.isArray(data) ? data : [];
        this.loadingCrops[batchId] = false;
      },
      error: (err) => {
        console.error(`❌ Failed to load crops for ${batchId}:`, err);
        this.error = 'Failed to load crops.';
        this.loadingCrops[batchId] = false;
      }
    });
  }

  /* ---------------- UI ---------------- */

  toggleExpand(batchId: string): void {
    if (this.expandedBatchId === batchId) {
      this.expandedBatchId = null;
      return;
    }

    this.expandedBatchId = batchId;

    // Always fetch fresh crops on expand
    this.fetchCropsForBatch(batchId);

    // 🔥 ensure bindings always exist
    if (!this.qualityUpdate[batchId]) {
      this.qualityUpdate[batchId] = { grade: '', confidence: null };
    }

    if (!this.statusUpdate[batchId]) {
      const batch = this.batches.find(b => b.batchId === batchId);
      this.statusUpdate[batchId] = batch?.status || '';
    }
  }

  /* ---------------- STATUS ---------------- */

  applyStatusUpdate(batchId: string): void {
    const status = this.statusUpdate[batchId];
    if (!status) return alert('Select status');

    this.loadingAction[batchId] = true;

    this.http.patch(`${this.apiBase}/${batchId}/status`, {
      status,
      userId: this.user.id
    }).subscribe({
      next: () => {
        // 🔥 Update batch status
        this.batches = this.batches.map(b =>
          b.batchId === batchId ? { ...b, status } : b
        );

        // 🔥 ALSO update crop statuses in UI
        if (this.batchCrops[batchId]) {
          this.batchCrops[batchId] = this.batchCrops[batchId].map(c => ({
            ...c,
            status
          }));
        }
        this.updated.emit(); // Refresh parent
      },
      error: () => alert('Status update failed'),
      complete: () => this.loadingAction[batchId] = false
    });
  }


  /* ---------------- QUALITY ---------------- */

  applyQualityUpdate(batchId: string): void {
    const q = this.qualityUpdate[batchId];
    if (!q.grade) return alert('Select grade');

    this.loadingAction[batchId] = true;

    this.http.patch(`${this.apiBase}/${batchId}/status`, {
      status: 'QUALITY_UPDATED',
      userId: this.user.id,
      qualityGrade: q.grade,
      confidence: q.confidence
    }).subscribe({
      next: () => { 
        alert('Quality updated!');
        // 🔥 Local update for instant feedback
        this.batches = this.batches.map(b => 
          b.batchId === batchId ? { ...b, avgQualityScore: q.confidence, qualityGrade: q.grade } : b
        );
        this.updated.emit(); // Refresh parent dashboard
      },
      error: () => alert('Quality update failed'),
      complete: () => this.loadingAction[batchId] = false
    });
  }

  /* ---------------- CROP CRUD ---------------- */

  startEditCrop(crop: any): void {
    this.editingCropId = crop.cropId;
    this.editForm = {
      cropName: crop.cropName,
      quantity: crop.quantity,
      price: crop.price || 0,
      expectedHarvestDate: this.formatDateForInput(crop.expectedHarvestDate)
    };
  }

  saveCropEdit(batchId: string): void {
    if (!this.editingCropId) return;

    this.http.put(`${environment.apiUrl}/crops/${this.editingCropId}`, {
      ...this.editForm,
      cropId: this.editingCropId
    }).subscribe({
      next: () => {
        alert('Crop updated successfully!');
        this.editingCropId = null;
        this.fetchCropsForBatch(batchId);
        this.fetchBatches(); // Refresh batch summaries
        this.updated.emit(); // Notify parent
      },
      error: () => alert('Failed to update crop')
    });
  }

  /* ---------------- SPLIT / MERGE ---------------- */

  splitBatch(batchId: string): void {
    const qty = prompt('Enter quantity to split');
    if (!qty) return;

    this.loadingAction[batchId] = true;

    this.http.post(`${this.apiBase}/${batchId}/split`, {
      quantity: Number(qty),
      userId: this.user.id
    }).subscribe({
      next: () => {
        this.fetchBatches();
        this.updated.emit();
      },
      error: () => alert('Split failed'),
      complete: () => this.loadingAction[batchId] = false
    });
  }

  mergeBatch(sourceId: string): void {
    const targetId = this.mergeTarget[sourceId];
    if (!targetId || targetId === sourceId) return;

    this.loadingAction[sourceId] = true;

    this.http.post(`${this.apiBase}/merge/${targetId}`, {
      sourceBatchIds: [sourceId],
      userId: this.user.id
    }).subscribe({
      next: () => {
        this.fetchBatches();
        this.updated.emit();
      },
      error: () => alert('Merge failed'),
      complete: () => this.loadingAction[sourceId] = false
    });
  }

  /* ---------------- HARVEST ---------------- */

  processDailyHarvest(): void {
    if (!confirm('Process today’s harvest?')) return;

    this.processingHarvest = true;

    const id = this.user?.id || this.user?.farmerId;
    this.http.post(`${this.apiBase}/process-daily-harvest/${id}`, {})
      .subscribe({
        next: () => this.fetchBatches(),
        complete: () => this.processingHarvest = false
      });
  }

  getQrUrl(batch: any): string {
    return `${window.location.origin}/trace/${batch.batchId}`;
  }

  formatDateForInput(dateStr: any): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '';
    return date.toISOString().split('T')[0];
  }
}
