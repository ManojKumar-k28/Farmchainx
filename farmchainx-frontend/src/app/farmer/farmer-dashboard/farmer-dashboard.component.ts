import { Component, OnInit, AfterViewInit, NgZone, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { environment } from '../../../environments/environment';

import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { ReportService, ReportResponse, ChartData } from '../../core/services/report.service';
import { InventoryService, Crop } from '../../core/services/inventory.service';
import { ListingModalComponent } from '../components/listing-modal/listing-modal.component';
import { AddCropModalComponent } from '../components/add-crop-modal/add-crop-modal.component';
import { BatchManagementComponent } from '../components/batch-management/batch-management.component';
import { LucideAngularModule } from 'lucide-angular';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartOptions } from 'chart.js';
import { Language } from '../../core/services/language.service';

@Component({
  selector: 'app-farmer-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ListingModalComponent,
    AddCropModalComponent,
    BatchManagementComponent,
    LucideAngularModule,
    BaseChartDirective,
    FormsModule
  ],
  templateUrl: './farmer-dashboard.component.html'
})
export class FarmerDashboardComponent implements OnInit, AfterViewInit {
  public auth = inject(AuthService);
  private router = inject(Router);
  private http = inject(HttpClient);
  public langService = inject(LanguageService);
  private reportService = inject(ReportService);
  public inventoryService = inject(InventoryService);
  private ngZone = inject(NgZone);

  currentLang: any;
  orders: any[] = [];
  history: any[] = [];
  
  // Analytics State
  report: ReportResponse | null = null;
  totalRevenue = 0;

  // Modals
  showListingModal = false;
  showAddCropModal = false;
  showBatchManagement = false;
  showUpdateSuccessModal = false;
  lastUpdatedBatchId = '';

  selectedCrop: any = null;
  editingMode = false;

  // Notification Toast
  showToast = false;
  toastMessage = '';
  toastType: 'success' | 'error' = 'success';

  // QR Modal
  showQrModal = false;
  qrBatchId = '';

  // Chart Configs
  public earningsChartConfig: ChartConfiguration = {
    type: 'line',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          padding: 12,
          titleFont: { family: 'Outfit', size: 13, weight: 'bold' },
          bodyFont: { family: 'Outfit', size: 12 },
          cornerRadius: 12,
          displayColors: false
        }
      },
      scales: {
        y: { 
          beginAtZero: true,
          grid: { color: 'rgba(0,0,0,0.03)' },
          ticks: { font: { family: 'Outfit', size: 10, weight: 'bold' }, color: '#64748b' }
        },
        x: {
          grid: { display: false },
          ticks: { font: { family: 'Outfit', size: 10, weight: 'bold' }, color: '#64748b' }
        }
      }
    }
  };

  public qualityChartConfig: ChartConfiguration = {
    type: 'doughnut',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { 
          position: 'bottom',
          labels: { font: { family: 'Outfit', size: 10, weight: 'bold' }, usePointStyle: true, padding: 20 }
        }
      }
    }
  };

  constructor() {
    this.currentLang = this.langService.currentLanguage();
  }

  ngOnInit(): void {
    this.refresh();
  }

  ngAfterViewInit(): void {
    this.initFarmerCanvas();
  }

  setLanguage(lang: Language) {
    this.langService.setLanguage(lang);
    this.currentLang = lang;
  }

  t(key: string): string {
    return this.langService.translate(key);
  }

  refresh(): void {
    const id = this.auth.user?.id || this.auth.user?.userId || this.auth.user?.farmerId;
    if (!id) return;

    this.inventoryService.fetchFarmerCrops(id).subscribe();
    this.fetchFarmerAnalytics(id);
    this.fetchHistory(id);
    
    this.selectedCrop = null; 
    this.editingMode = false;
  }

  showNotification(msg: string, type: 'success' | 'error' = 'success') {
    this.toastMessage = msg;
    this.toastType = type;
    this.showToast = true;
    setTimeout(() => {
      this.showToast = false;
    }, 4000);
  }

  fetchFarmerAnalytics(id: string): void {
    this.reportService.getFarmerReport(id).subscribe({
      next: res => {
        this.report = res;
        this.totalRevenue = res.keyMetrics['totalRevenue'] || 0;
        this.initCharts(res.charts);
      },
      error: err => console.error('❌ Analytics Error:', err)
    });
  }

  private initCharts(charts: ChartData[]) {
    charts.forEach(chart => {
      if (chart.id === 'revenue') {
        this.earningsChartConfig.data = {
          labels: chart.labels,
          datasets: [{
            label: 'Earnings (₹)',
            data: chart.datasets[0].data,
            borderColor: '#10b981',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            fill: true,
            tension: 0.4
          }]
        };
      } else if (chart.id === 'quality') {
        this.qualityChartConfig.data = {
          labels: chart.labels,
          datasets: [{
            data: chart.datasets[0].data,
            backgroundColor: ['#10b981', '#fbbf24', '#3b82f6', '#ef4444', '#a855f7']
          }]
        };
      }
    });
  }

  fetchHistory(id: string): void {
    this.http
      .get<any>(`${environment.apiUrl}/batches/farmer/${id}/history?t=${new Date().getTime()}`)
      .subscribe({
        next: (res) => {
          this.history = res?.data || (Array.isArray(res) ? res : []);
        },
        error: (err) => console.error('History Error:', err)
      });
  }

  getEventIcon(status: string): string {
    const s = status?.toUpperCase() || '';
    if (s.includes('SOWED')) return '🌱';
    if (s.includes('HARVESTED')) return '🌾';
    if (s.includes('APPROVED')) return '✅';
    if (s.includes('REJECTED')) return '❌';
    if (s.includes('SPLIT')) return '✂️';
    if (s.includes('MERGED')) return '🔗';
    if (s.includes('QUALITY')) return '🛡️';
    if (s.includes('LISTED')) return '🛒';
    return '📦';
  }

  formatHistoryDate(ts: string): string {
    if (!ts) return 'Unknown';
    const date = new Date(ts);
    const diff = new Date().getTime() - date.getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);

    if (mins < 1) return 'JUST NOW';
    if (mins < 60) return `${mins} MINS AGO`;
    if (hours < 24) return `${hours} HOURS AGO`;
    if (days === 1) return 'YESTERDAY';
    return `${days} DAYS AGO`;
  }

  get farmerId(): string {
    const u = this.auth.user;
    return u?.id || u?.userId || u?.farmerId || '';
  }

  onCropAdded(data: any): void {
    this.lastUpdatedBatchId = data?.batchId || '';
    this.showNotification('Asset Synchronized Successfully', 'success');
    this.refresh();
  }

  deleteCrop(cropId: number): void {
    if (!confirm('Permanent deletion from the ledger is irreversible. Proceed?')) return;
    this.inventoryService.deleteCrop(cropId).subscribe({
      next: () => this.showNotification('Digital Asset Wiped', 'success'),
      error: () => this.showNotification('Synchronization Failed', 'error')
    });
  }

  openAddModal(): void {
    this.selectedCrop = null;
    this.editingMode = false;
    this.showAddCropModal = true;
  }

  editCrop(crop: any): void {
    this.selectedCrop = crop;
    this.editingMode = true;
    this.showAddCropModal = true;
  }

  openListing(crop: any): void {
    this.selectedCrop = { ...crop, farmerId: this.farmerId };
    this.showListingModal = true;
  }

  onListingSuccess(data: any): void {
    this.refresh();
  }

  openTrace(batchId?: string): void {
    if (!batchId) return;
    this.qrBatchId = batchId;
    this.showQrModal = true;
  }

  initFarmerCanvas() {
    this.ngZone.runOutsideAngular(() => {
      const canvas = document.getElementById('farmer-canvas') as HTMLCanvasElement;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      
      const resize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      };
      window.addEventListener('resize', resize);
      resize();
      
      let particles = Array.from({length: 30}).map(() => ({
          x: Math.random() * canvas.width, y: Math.random() * canvas.height,
          vy: (Math.random() - 0.5) * 0.8, vx: (Math.random() - 0.5) * 0.8
      }));

      const draw = () => {
          ctx.clearRect(0,0, canvas.width, canvas.height);
          ctx.fillStyle = 'rgba(16, 185, 129, 0.15)'; 
          particles.forEach(p => {
              p.x += p.vx; p.y += p.vy;
              if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
              if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
              ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI*2); ctx.fill();
          });
          ctx.strokeStyle = 'rgba(16, 185, 129, 0.08)';
          for(let i=0; i<particles.length; i++) {
              for(let j=i+1; j<particles.length; j++) {
                  let d = Math.hypot(particles[i].x-particles[j].x, particles[i].y-particles[j].y);
                  if(d < 180) { ctx.beginPath(); ctx.moveTo(particles[i].x, particles[i].y); ctx.lineTo(particles[j].x, particles[j].y); ctx.stroke(); }
              }
          }
          requestAnimationFrame(draw);
      };
      draw();
    });
  }

  trackByCropId(_: number, crop: any) {
    return crop.cropId;
  }

  onImageError(event: Event) {
    (event.target as HTMLImageElement).src = 'assets/placeholder.png';
  }
}
