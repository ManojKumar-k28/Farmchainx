import { Component, OnInit, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule, Location } from '@angular/common';
import { BatchService } from '../../core/services/batch.service';
import { AuthService } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';

interface TraceStep {
  status: string;
  timestamp: string;
  changedBy?: string;
  location?: string;
  remarks?: string;
}

@Component({
  selector: 'app-traceability',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './traceability.component.html',
  styleUrls: ['./traceability.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class TraceabilityComponent implements OnInit {
  // Using Signals for optimized change detection
  batchId = signal<string | null>(null);
  traceSteps = signal<TraceStep[]>([]);
  farmerId = signal<string | null>(null);
  cropName = signal<string | null>(null);
  variety = signal<string | null>(null);
  qualityGrade = signal<string | null>(null);
  status = signal<string | null>(null);
  locationStr = signal<string | null>(null);
  harvestDate = signal<string | null>(null);
  imageUrl = signal<string | null>(null);
  aiConfidence = signal<number | null>(null);
  farmerState = signal<string | null>(null);
  farmerDistrict = signal<string | null>(null);
  distributorId = signal<string | null>(null);
  deliveryPlace = signal<string | null>(null);
  deliveryLocation = signal<string | null>(null);
  estimatedDelivery = signal<string | null>(null);
  loading = signal<boolean>(true);

  // Computed signal for better performance
  hasTrace = computed(() => this.traceSteps().length > 0);

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private auth: AuthService,
    private batchService: BatchService,
    private locService: Location
  ) { }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('batchId');
    this.batchId.set(id);
    if (id) {
      this.fetchTrace(id);
    }
  }

  fetchTrace(batchId: string) {
    this.loading.set(true);
    this.batchService.getBatchTrace(batchId).subscribe({
      next: (res) => {
        this.farmerId.set(res.farmerId);
        this.cropName.set(res.cropName || res.cropType || 'Not Available');
        this.variety.set(res.variety);
        this.qualityGrade.set(res.qualityGrade);
        this.status.set(res.status);
        this.locationStr.set(res.location);
        this.harvestDate.set(res.harvestDate);
        this.aiConfidence.set(res.aiConfidence || res.avgQualityScore);
        this.farmerState.set(res.farmerState);
        this.farmerDistrict.set(res.farmerDistrict);
        this.distributorId.set(res.distributorId || 'Not Assigned');
        this.deliveryPlace.set(res.deliveryPlace || res.destinationCity || null);
        this.deliveryLocation.set(res.deliveryLocation || res.deliveryAddress || null);
        this.estimatedDelivery.set(res.estimatedDeliveryDate || res.expectedDelivery || null);
        this.traceSteps.set(res.traces || []);

        if (res.imageUrl) {
          if (res.imageUrl.startsWith('http')) {
            this.imageUrl.set(res.imageUrl);
          } else {
            const base = environment.apiUrl.split('/api/')[0];
            const path = res.imageUrl.startsWith('/') ? res.imageUrl : `/${res.imageUrl}`;
            this.imageUrl.set(`${base}${encodeURI(path)}`);
          }
        }

        this.loading.set(false);
      },
      error: (err) => {
        console.error('Error fetching trace:', err);
        this.loading.set(false);
      }
    });
  }

  goBack() {
    const role = this.auth.userValue?.role;
    if (!role) {
      this.router.navigate(['/']);
      return;
    }

    switch (role) {
      case 'ADMIN':
        this.router.navigate(['/admin/dashboard']);
        break;
      case 'FARMER':
        this.router.navigate(['/farmer/dashboard']);
        break;
      case 'DISTRIBUTOR':
        this.router.navigate(['/distributor/dashboard']);
        break;
      case 'BUYER':
        this.router.navigate(['/consumer/dashboard']);
        break;
      default:
        this.router.navigate(['/']);
    }
  }

  onImageError(event: Event) {
    (event.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&q=80&w=800';
  }

  refresh() {
    const id = this.batchId();
    if (id) {
      this.fetchTrace(id);
    }
  }

  formatDateTime(isoDate: string): string {
    const date = new Date(isoDate);
    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    }).replace(',', ' ·');
  }

  getStatusBullet(status: string) {
    const s = status.toLowerCase();
    switch (s) {
      case 'sowed':
        return { classes: 'bg-blue-100/80 text-blue-700', emoji: '🌱' };
      case 'planted':
        return { classes: 'bg-green-100/80 text-green-700', emoji: '🍀' };
      case 'growing':
        return { classes: 'bg-yellow-100/80 text-yellow-700', emoji: '🌿' };
      case 'ready_for_harvest':
        return { classes: 'bg-orange-100/80 text-orange-700', emoji: '🌾' };
      case 'harvested':
        return { classes: 'bg-green-200/80 text-green-800', emoji: '🚜' };
      case 'listed':
        return { classes: 'bg-purple-100/80 text-purple-700', emoji: '🏪' };
      case 'sold':
        return { classes: 'bg-emerald-600 text-white', emoji: '💰' };
      case 'rejected':
        return { classes: 'bg-rose-100 text-rose-700', emoji: '❌' };
      case 'approved':
        return { classes: 'bg-emerald-100 text-emerald-700', emoji: '✔️' };
      case 'quality_updated':
        return { classes: 'bg-indigo-100/80 text-indigo-700', emoji: '🔍' };
      default:
        return { classes: 'bg-slate-100 text-slate-500', emoji: '🔘' };
    }
  }

  trackByTimestamp(index: number, item: TraceStep) {
    return item.timestamp;
  }
}

