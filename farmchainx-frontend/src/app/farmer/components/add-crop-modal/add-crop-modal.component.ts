import { Component, Input, Output, EventEmitter, OnInit, inject, DestroyRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { InventoryService } from '../../../core/services/inventory.service';
import { GeolocationService } from '../../../core/services/geolocation.service';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-add-crop-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './add-crop-modal.component.html'
})
export class AddCropModalComponent implements OnInit {
  private http = inject(HttpClient);
  public auth = inject(AuthService);
  private inventoryService = inject(InventoryService);
  private geo = inject(GeolocationService);
  private destroyRef = inject(DestroyRef);
  private cdr = inject(ChangeDetectorRef);

  private readonly PLACEHOLDER_KEY = 'photo-1523348837708-15d4a09cfac2';

  @Input() farmerId!: string;
  @Input() crop: any = null; 
  @Output() close = new EventEmitter<void>();
  @Output() cropAdded = new EventEmitter<any>();

  loading = false;
  success = false;
  error = '';

  cropImage: File | null = null;
  previewUrl: string | null = null;

  generatedBatchId = '';
  qrValue = '';

  gpsDetecting = false;
  private locationRequestActive = false;
  today = this.getTodayString();

  cropTypes = [
    'TOMATO', 'WHEAT', 'RICE', 'POTATO', 'CORN', 'CARROT',
    'LETTUCE', 'SPINACH', 'ONION', 'GARLIC', 'CUCUMBER',
    'PEPPER', 'EGGPLANT', 'BEANS', 'PEAS', 'OTHER'
  ];

  form: any = {
    cropName: '',
    cropType: '',
    sowDate: '',
    expectedHarvestDate: '',
    location: '',
    coordinates: '',
    price: '',
    quantity: '',
    status: 'SOWED',
    description: ''
  };

  constructor() {
    // 1. Listen to the global detecting state to stop our local spinner
    toObservable(this.geo.detecting)
      .pipe(takeUntilDestroyed())
      .subscribe(isDetecting => {
        if (!isDetecting) {
          setTimeout(() => {
            this.gpsDetecting = false;
            this.cdr.detectChanges();
          });
        }
      });

    // 2. Listen to structured keywords for "Proper Response"
    toObservable(this.geo.keywords)
      .pipe(takeUntilDestroyed())
      .subscribe(kw => {
        if (kw && this.locationRequestActive) {
          setTimeout(() => {
            const parts = [kw.city || kw.village || kw.town, kw.district, kw.state].filter(Boolean);
            this.form.location = parts.join(', ');
            this.cdr.detectChanges();
          });
        }
      });

    // 3. Fallback to placeName (detailed address) as it arrives
    toObservable(this.geo.placeName)
      .pipe(takeUntilDestroyed())
      .subscribe(place => {
        if (place && this.locationRequestActive) {
          setTimeout(() => {
            this.form.location = place;
            this.cdr.detectChanges();
          });
        }
      });

    // 4. Initial coordinate feedback
    toObservable(this.geo.location)
      .pipe(takeUntilDestroyed())
      .subscribe(loc => {
        if (loc && this.locationRequestActive && !this.form.location.includes(',')) {
          setTimeout(() => {
            this.form.location = `${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}`;
            this.cdr.detectChanges();
          });
        }
      });
    
    // 5. Raw Coordinates for traceability
    toObservable(this.geo.coordinates)
      .pipe(takeUntilDestroyed())
      .subscribe(coords => {
        if (coords && this.locationRequestActive) {
          setTimeout(() => {
            this.form.coordinates = coords;
            this.cdr.detectChanges();
          });
        }
      });

    toObservable(this.geo.error)
      .pipe(takeUntilDestroyed())
      .subscribe(err => {
        if (err && this.gpsDetecting) {
          setTimeout(() => {
            this.error = err || 'Detection failed';
            this.gpsDetecting = false;
            // Clear the "Localizing..." prefix if it failed
            if (this.form.location === '🛰️ Localizing...') {
              this.form.location = '';
            }
            this.cdr.detectChanges();
          });
        }
      });
  }

  ngOnInit(): void {
    if (this.auth.user?.location) {
      this.form.location = this.auth.user.location;
    }

    if (this.crop) {
      this.prefillForm(this.crop);
      const cid = this.crop.cropId || this.crop.id;
      if (cid) {
        this.http.get<any>(`${environment.apiUrl}/crops/${cid}`).subscribe({
          next: (res) => {
            const latest = res?.data || res;
            if (latest) this.prefillForm(latest);
          }
        });
      }
    }
  }

  prefillForm(data: any): void {
    this.form = {
      ...this.form,
      ...data,
      sowDate: this.formatDateForInput(data.sowDate),
      expectedHarvestDate: this.formatDateForInput(data.expectedHarvestDate),
      cropId: data.cropId,
      price: data.price?.toString() || '',
      quantity: data.quantity?.toString() || '',
      coordinates: data.coordinates || '',
      description: data.description || ''
    };

    if (data.cropType) {
      this.form.cropType = data.cropType.toUpperCase();
    }

    const img = this.getImageUrl(data);
    if (img && !img.includes(this.PLACEHOLDER_KEY)) {
      this.previewUrl = img;
    } else {
      this.previewUrl = null;
    }
  }

  getTodayString(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  formatDateForInput(d: any): string {
    if (!d) return '';
    const date = new Date(d);
    return date.toISOString().split('T')[0];
  }

  detectGPS(): void {
    this.gpsDetecting = true;
    this.locationRequestActive = true;
    this.error = '';
    this.form.location = '🛰️ Localizing...';
    this.form.coordinates = '';
    
    // Clear previous results to ensure fresh "keywords" arrival
    this.geo.location.set(null);
    this.geo.coordinates.set(null);
    this.geo.keywords.set(null);
    this.geo.placeName.set(null); 
    
    // Force Change Detection for "Localizing..." status
    this.cdr.detectChanges();
    
    this.geo.getCurrentPosition();
  }

  onFileChange(e: any) {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      this.error = 'File too large (Max 5MB)';
      return;
    }
    this.cropImage = file;
    this.previewUrl = URL.createObjectURL(file);
  }

  validate(): boolean {
    const f = this.form;
    if (!f.cropName.trim() || !f.cropType || !f.sowDate || !f.price || !f.quantity) {
      this.error = 'Missing required ledger fields';
      return false;
    }
    return true;
  }

  submit() {
    if (!this.validate()) return;

    this.loading = true;
    this.error = '';

    const cropData: any = {
      farmerId: this.farmerId,
      cropName: this.form.cropName.trim(),
      cropType: this.form.cropType,
      sowDate: this.form.sowDate,
      expectedHarvestDate: this.form.expectedHarvestDate || null,
      location: this.form.location.trim(),
      price: parseFloat(this.form.price) || 0,
      quantity: this.form.quantity.toString(),
      status: this.form.status || 'SOWED',
      description: this.form.description?.trim() || null
    };

    if (this.isEditMode) {
      cropData.cropId = this.crop.cropId;
      cropData.batchId = this.crop.batchId;
    }

    const payload = new FormData();
    payload.append('crop', new Blob([JSON.stringify(cropData)], { type: 'application/json' }));
    if (this.cropImage) payload.append('image', this.cropImage, this.cropImage.name);

    const call = this.isEditMode 
      ? this.inventoryService.updateCrop(this.crop.cropId, payload)
      : this.inventoryService.addCrop(payload);

    call.subscribe({
      next: (res) => {
        const data = res?.data || res;
        this.generatedBatchId = data.batchId || cropData.batchId || 'SYNC_COMPLETE';
        this.qrValue = `https://farmchainx.com/trace/${this.generatedBatchId}`;
        this.success = true;
        this.loading = false;
        this.cropAdded.emit(data);
      },
      error: (err) => {
        this.error = 'Synchronized node rejected payload';
        this.loading = false;
      }
    });
  }

  get isEditMode(): boolean {
    return !!this.crop?.cropId;
  }

  saveDraft() {
    this.closeModal();
  }

  get harvestPeriod(): number {
    if (!this.form.sowDate || !this.form.expectedHarvestDate) return 0;
    const diff = new Date(this.form.expectedHarvestDate).getTime() - new Date(this.form.sowDate).getTime();
    return Math.max(0, Math.ceil(diff / (1000 * 3600 * 24)));
  }

  reset() {
    this.success = false;
    this.form = {
      cropName: '',
      cropType: '',
      sowDate: this.getTodayString(),
      expectedHarvestDate: '',
      location: this.auth.user?.location || '',
      price: '',
      quantity: '',
      status: 'SOWED'
    };
    this.previewUrl = null;
    this.cropImage = null;
    this.error = '';
  }

  closeModal() {
    this.close.emit();
  }

  getImageUrl(crop: any): string {
    const imgPath = crop?.cropImageUrl || crop?.imagePath || crop?.image;
    if (!imgPath || imgPath.includes(this.PLACEHOLDER_KEY)) return '';
    
    if (imgPath.startsWith('http')) return imgPath;
    
    const base = environment.apiUrl.split('/api/')[0];
    return `${base}${encodeURI(imgPath.startsWith('/') ? imgPath : `/${imgPath}`)}`;
  }
}
