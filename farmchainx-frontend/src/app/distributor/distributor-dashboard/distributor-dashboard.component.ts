import { Component, OnInit, signal, computed, ChangeDetectionStrategy, OnDestroy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { BatchCardComponent } from '../batch-card/batch-card.component';
import { Subscription } from 'rxjs';
import { ReportService, ReportResponse, ChartData } from '../../core/services/report.service';
import { LanguageService } from '../../core/services/language.service';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-distributor-dashboard',
  standalone: true,
  imports: [CommonModule, BatchCardComponent, BaseChartDirective, LucideAngularModule],
  templateUrl: './distributor-dashboard.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DistributorDashboardComponent implements OnInit, OnDestroy {

  protected readonly Math = Math;
  distributorId = signal<string | null>(null);
  tab = signal<'BATCHES' | 'ORDERS' | 'HISTORY' | 'ANALYTICS' | 'APPROVED_CROPS'>('BATCHES');

  pendingBatches = signal<any[]>([]);
  approvedBatches = signal<any[]>([]);
  orders = signal<any[]>([]);
  loading = signal<boolean>(false);

  // New Analytical Data
  report = signal<ReportResponse | null>(null);
  
  // Computed for template
  totalEarnings = computed(() => this.report()?.keyMetrics?.['distributorProfit'] || 0);

  earningsChartData = computed<ChartConfiguration['data']>(() => {
    const r = this.report();
    if (!r) return { labels: [], datasets: [] };
    const chart = r.charts.find(c => c.id === 'dist_profit');
    return {
      labels: chart?.labels || [],
      datasets: [{
        label: 'Earnings',
        data: chart?.datasets[0].data || [],
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        tension: 0.4
      }]
    };
  });

  liveOrders(): any[] {
    return this.orders().filter(o => !['COMPLETED', 'DELIVERED', 'CANCELLED'].includes(o.status));
  }

  historyOrders(): any[] {
    return this.orders().filter(o => ['COMPLETED', 'DELIVERED', 'CANCELLED'].includes(o.status));
  }

  // Chart Configs for Analytics Tab
  commissionChartData = computed<ChartConfiguration['data']>(() => {
    const r = this.report();
    if (!r) return { labels: [], datasets: [] };
    const chart = r.charts.find(c => c.id === 'dist_profit');
    return {
      labels: chart?.labels || [],
      datasets: [{
        label: 'Commission (₹)',
        data: chart?.datasets[0].data || [],
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        tension: 0.4
      }]
    };
  });

  statusChartData = computed<ChartConfiguration['data']>(() => {
    const r = this.report();
    if (!r) return { labels: [], datasets: [] };
    const chart = r.charts.find(c => c.id === 'delivery_status');
    return {
      labels: chart?.labels || [],
      datasets: [{
        data: chart?.datasets[0].data || [],
        backgroundColor: ['#10b981', '#fbbf24', '#3b82f6', '#ef4444', '#a855f7']
      }]
    };
  });

  commonChartOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true } }
  };

  doughnutOptions: ChartConfiguration['options'] = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { position: 'bottom' } }
  };

  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private router = inject(Router);
  private reportService = inject(ReportService);
  private langService = inject(LanguageService);

  private subscriptions: Subscription = new Subscription();
  private API = environment.apiUrl;

  constructor() { }

  ngOnInit(): void {
    const user = this.auth.userValue;
    if (!user) return;

    const id = user.id || user.distributorId || user.userId;
    this.distributorId.set(id);

    this.refreshAll();
  }

  t(key: string): string {
    return this.langService.translate(key);
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  refreshAll(): void {
    this.fetchBatches();
    this.fetchOrders();
    this.fetchAnalytics();
  }

  fetchAnalytics(): void {
    const id = this.distributorId();
    if (!id) return;

    this.subscriptions.add(this.reportService.getDistributorReport(id).subscribe({
      next: res => this.report.set(res),
      error: err => console.error('❌ Error fetching analytics:', err)
    }));
  }

  fetchBatches(): void {
    const dId = this.distributorId();
    this.loading.set(true);

    this.subscriptions.add(this.http.get<any>(`${this.API}/batches?status=pending`)
      .subscribe({
        next: res => {
          const data = res?.data || (Array.isArray(res) ? res : []);
          this.pendingBatches.set(data.filter((b: any) => b != null));
        },
        error: err => console.error('❌ Error fetching pending batches:', err),
        complete: () => this.loading.set(false)
      }));

    this.subscriptions.add(this.http.get<any>(`${this.API}/batches?distributorId=${dId}`)
      .subscribe({
        next: res => {
          const data = res?.data || (Array.isArray(res) ? res : []);
          this.approvedBatches.set(data.filter((b: any) => b != null));
        },
        error: err => console.error('❌ Error fetching approved batches:', err)
      }));
  }

  fetchOrders(): void {
    const dId = this.distributorId();
    if (!dId) return;

    const cacheBreaker = new Date().getTime();
    this.subscriptions.add(this.http.get<any>(`${this.API}/orders?distributorId=${dId}&t=${cacheBreaker}`)
      .subscribe({
        next: res => {
          const data = res?.data || (Array.isArray(res) ? res : []);
          this.orders.set(data.filter((o: any) => o != null && o.status));
        },
        error: (err) => console.error('❌ Error loading distributor orders:', err)
      }));
  }

  updateLogisticsStatus(order: any, status: string, promptLocation: boolean = false): void {
    let location = '';
    if (promptLocation) {
      location = prompt('Enter current location (e.g. Warehouse Name or City):') || '';
      if (!location) return;
    }

    this.subscriptions.add(this.http.patch(`${this.API}/orders/${order.orderId || order.id}/logistics`, null, {
      params: { status, distributorId: (this.distributorId() || ''), location }
    }).subscribe(() => {
      this.refreshAll();
    }));
  }

  processNextLogisticsStep(order: any): void {
    const statusMap: any = {
      'CONFIRMED': 'WAITING_FOR_WAREHOUSE',
      'WAITING_FOR_WAREHOUSE': 'ARRIVED_AT_WAREHOUSE',
      'ARRIVED_AT_WAREHOUSE': 'IN_TRANSMISSION',
      'IN_TRANSMISSION': 'SHIPPED',
      'SHIPPED': 'DELIVERED'
    };

    const nextStatus = statusMap[order.status];
    if (nextStatus) {
      const needsLocation = ['ARRIVED_AT_WAREHOUSE', 'IN_TRANSMISSION'].includes(nextStatus);
      this.updateLogisticsStatus(order, nextStatus, needsLocation);
    }
  }

  getNextStepName(status: string): string {
    const names: any = {
      'CONFIRMED': 'Ready for Warehouse',
      'WAITING_FOR_WAREHOUSE': 'Mark Arrived at Warehouse',
      'ARRIVED_AT_WAREHOUSE': 'Start Transit',
      'IN_TRANSMISSION': 'Mark as Shipped',
      'SHIPPED': 'Complete Delivery'
    };
    return names[status] || 'Next Step';
  }

  getOrderProgress(status: string): number {
    const steps = ['PENDING', 'PAID', 'CONFIRMED', 'WAITING_FOR_WAREHOUSE', 'ARRIVED_AT_WAREHOUSE', 'IN_TRANSMISSION', 'SHIPPED', 'DELIVERED', 'COMPLETED'];
    const idx = steps.indexOf(status);
    return idx === -1 ? 0 : (idx / (steps.length - 1)) * 100;
  }

  approveBatch(batch: any): void {
    const batchId = typeof batch === 'string' ? batch : batch.batchId;
    const distId = this.distributorId() || '';
    if (!distId) return;

    this.http.put(`${this.API}/batches/${batchId}/approve`, null, {
      params: { distributorId: distId }
    }).subscribe({
      next: () => this.refreshAll(),
      error: (err) => alert(`Approval failed: ${err.message}`)
    });
  }

  rejectBatch(batch: any): void {
    const batchId = typeof batch === 'string' ? batch : batch.batchId;
    if (!confirm('Are you sure you want to reject this batch?')) return;
    
    this.http.put(`${this.API}/batches/${batchId}/reject`, null)
      .subscribe(() => this.refreshAll());
  }

  confirmPayment(order: any): void {
    const dId = this.distributorId();
    if (!dId) return;
    if (!confirm('Confirm collection of payment for this delivery?')) return;
    
    this.subscriptions.add(this.http.patch(`${this.API}/orders/${order.orderId || order.id}/confirm-payment`, null, {
        params: { distributorId: dId }
    }).subscribe({
        next: () => {
            this.refreshAll();
            alert('✅ Payment collected and order successfully completed!');
        },
        error: (err) => alert('❌ Error confirming payment. Please try again.')
    }));
  }

  goToTrace(batchId: string): void {
    this.router.navigate(['/distributor/trace', batchId]);
  }

  onTabChange(t: 'BATCHES' | 'ORDERS' | 'HISTORY' | 'ANALYTICS' | 'APPROVED_CROPS') {
    this.tab.set(t);
  }

  onImageError(event: any): void {
    event.target.src = 'https://images.unsplash.com/photo-1615485290382-441e4d0c9cb5?auto=format&fit=crop&q=80&w=400';
  }

  getImageUrl(order: any): string {
    if (!order?.cropImageUrl) return 'https://images.unsplash.com/photo-1615485290382-441e4d0c9cb5?auto=format&fit=crop&q=80&w=400';
    return order.cropImageUrl.startsWith('http') ? order.cropImageUrl : `${environment.apiUrl.split('/api/')[0]}${order.cropImageUrl.startsWith('/') ? '' : '/'}${order.cropImageUrl}`;
  }
}
