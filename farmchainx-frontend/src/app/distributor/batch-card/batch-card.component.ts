import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { environment } from '../../../environments/environment';

export interface Batch {
  batchId: string;
  cropType?: string;
  cropImageUrl?: string;
  status?: string;
  totalQuantity?: number;
  price?: number;
  listingQuantity?: number;
  farmerName?: string;
  farmerId?: string;
  distributorId?: string;
  location?: string;
  avgQualityScore?: number;
  certification?: string;
}

@Component({
  selector: 'app-batch-card',
  standalone: true, // important if using standalone component
  imports: [CommonModule], // ✅ Add CommonModule here
  templateUrl: './batch-card.component.html',
})
export class BatchCardComponent {
  @Input() batch!: Batch;
  @Input() readOnly: boolean = false;

  @Output() approve = new EventEmitter<string>();
  @Output() reject = new EventEmitter<string>();
  @Output() trace = new EventEmitter<string>();

  get imageUrl(): string {
    if (!this.batch?.cropImageUrl) {
      return 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23e5e7eb" width="400" height="300"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%239ca3af" font-family="sans-serif" font-size="18"%3ENo Image%3C/text%3E%3C/svg%3E';
    }

    const path = this.batch.cropImageUrl.startsWith('/')
      ? this.batch.cropImageUrl
      : `/${this.batch.cropImageUrl}`;
    const base = environment.apiUrl.split('/api/')[0];
    return `${base}${encodeURI(path)}`;
  }

  onImageError(event: Event) {
    (event.target as HTMLImageElement).src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23e5e7eb" width="400" height="300"/%3E%3Ctext x="50%25" y="50%25" dominant-baseline="middle" text-anchor="middle" fill="%239ca3af" font-family="sans-serif" font-size="18"%3EImage Not Found%3C/text%3E%3C/svg%3E';
  }

  emitApprove() {
    this.approve.emit(this.batch.batchId);
  }

  emitReject() {
    this.reject.emit(this.batch.batchId);
  }

  emitTrace() {
    this.trace.emit(this.batch.batchId);
  }
}
