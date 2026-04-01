import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { LucideAngularModule } from 'lucide-angular';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { ReportService, ReportResponse, ChartData } from '../../../core/services/report.service';
import { ChartConfiguration, ChartOptions, ChartType } from 'chart.js';

@Component({
  selector: 'app-report-dashboard',
  standalone: true,
  imports: [CommonModule, BaseChartDirective, LucideAngularModule],
  templateUrl: './report-dashboard.component.html',
  styleUrls: ['./report-dashboard.component.scss']
})
export class ReportDashboardComponent implements OnInit {
  @Input() role: 'FARMER' | 'CONSUMER' | 'DISTRIBUTOR' | 'ADMIN' = 'FARMER';
  @Input() userId?: string;

  reportData?: ReportResponse;
  recentTransactions = signal<any[]>([]);
  loading = true;
  error?: string;

  constructor(
    private reportService: ReportService,
    private http: HttpClient,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.fetchReport();
    if (this.role === 'DISTRIBUTOR' && this.userId) {
      this.fetchRecentLogs();
    }
  }

  fetchRecentLogs(): void {
    this.http.get<any>(`${environment.apiUrl}/orders?distributorId=${this.userId}`)
      .subscribe({
        next: (res) => {
          const data = res?.data || (Array.isArray(res) ? res : []);
          const history = data.filter((o: any) => o?.status === 'COMPLETED' || o?.status === 'DELIVERED');
          this.recentTransactions.set(history.slice(0, 5)); // Show latest 5
        }
      });
  }

  getImageUrl(order: any): string {
    if (!order?.cropImageUrl) return 'https://images.unsplash.com/photo-1615485290382-441e4d0c9cb5?auto=format&fit=crop&q=80&w=400';
    if (order.cropImageUrl.startsWith('http')) return order.cropImageUrl;
    const base = environment.apiUrl.split('/api/')[0];
    const path = order.cropImageUrl.startsWith('/') ? order.cropImageUrl : `/${order.cropImageUrl}`;
    return `${base}${path}`;
  }

  goToTrace(id: any): void {
     this.router.navigate(['/trace', id]);
  }

  refresh(): void {
    this.error = undefined;
    this.fetchReport();
  }

  fetchReport(): void {
    this.loading = true;
    let obs$;

    switch (this.role) {
      case 'FARMER':
        obs$ = this.reportService.getFarmerReport(this.userId || '');
        break;
      case 'CONSUMER':
        obs$ = this.reportService.getConsumerReport(this.userId || '');
        break;
      case 'DISTRIBUTOR':
        obs$ = this.reportService.getDistributorReport(this.userId || '');
        break;
      case 'ADMIN':
        obs$ = this.reportService.getAdminReport();
        break;
    }

    obs$?.subscribe({
      next: (data) => {
        this.reportData = data;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Failed to load report data';
        this.loading = false;
        console.error(err);
      }
    });
  }

  getChartConfig(chart: ChartData): ChartConfiguration {
    return {
      type: chart.type as ChartType,
      data: {
        labels: chart.labels,
        datasets: chart.datasets.map((ds, idx) => ({
          ...ds,
          backgroundColor: this.getColors(chart.type, idx, chart.labels),
          borderColor: chart.type === 'line' ? this.getColors('line', idx)[0] : undefined,
          fill: chart.type === 'line' ? 'origin' : false
        }))
      },
      options: this.getChartOptions(chart.title)
    };
  }

  private getChartOptions(title: string): ChartOptions {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: true, position: 'bottom' },
        title: { display: true, text: title, font: { size: 16 } }
      }
    };
  }

  private getColors(type: string, index: number, labels?: string[]): string[] {
    const palettes = [
      ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#84cc16'], // Emerald, Blue, Amber, Red, Violet, Cyan, Pink, Lime
      ['#34d399', '#60a5fa', '#fbbf24', '#f87171', '#a78bfa', '#22d3ee', '#f472b6', '#bef264']
    ];
    
    if (labels && labels.length > 0) {
      return labels.map(label => this.getCropColor(label));
    }

    if (type === 'pie' || type === 'doughnut') {
      return palettes[0];
    }
    return [palettes[0][index % palettes[0].length]];
  }

  private getCropColor(name: string): string {
    const n = name.toUpperCase();
    if (n.includes('TOMATO')) return '#ef4444'; // Red
    if (n.includes('WHEAT')) return '#f59e0b'; // Amber
    if (n.includes('RICE')) return '#fef3c7'; // Cream-ish
    if (n.includes('POTATO')) return '#b45309'; // Brown
    if (n.includes('CORN')) return '#fbbf24'; // Yellow
    if (n.includes('CARROT')) return '#f97316'; // Orange
    if (n.includes('LETTUCE')) return '#22c55e'; // Green
    if (n.includes('ONION')) return '#a855f7'; // Purple
    
    // Hash-based color for others
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const colors = ['#10b981', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];
    return colors[Math.abs(hash) % colors.length];
  }

  downloadExcel(): void {
    if (!this.reportData) return;
    
    // Create detailed export data
    const exportData = this.reportData.charts[0]?.labels.map((label, idx) => {
      const row: any = { 'Item/Data': label };
      this.reportData?.charts[0].datasets.forEach(ds => {
        row[ds.label] = ds.data[idx];
      });
      return row;
    }) || [];

    // Add key metrics at the bottom
    exportData.push({});
    exportData.push({ 'Item/Data': '--- KEY METRICS ---' });
    Object.entries(this.reportData.keyMetrics).forEach(([key, val]) => {
      exportData.push({ 
        'Item/Data': key.replace(/([A-Z])/g, ' $1').toUpperCase(),
        'Value': val
      });
    });

    this.reportService.exportToExcel(exportData, `${this.role}_Log_Report_${new Date().toLocaleDateString()}`);
  }

  downloadPdf(): void {
    if (!this.reportData) return;

    const columns = ['Metric / Indicator', 'Status / Value'];
    const data = Object.entries(this.reportData.keyMetrics).map(([key, val]) => [
      key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
      typeof val === 'number' ? val.toLocaleString('en-IN') : val.toString()
    ]);

    // Add analytical rows from charts if available
    if (this.reportData.charts.length > 0) {
      data.push([{ content: 'Performance Breakdown', colSpan: 2, styles: { fillColor: [240, 240, 240], fontStyle: 'bold' } }]);
      const firstChart = this.reportData.charts[0];
      firstChart.labels.forEach((label, idx) => {
        data.push([label, firstChart.datasets[0].data[idx].toString()]);
      });
    }

    this.reportService.exportToPdf(
      `${this.role} Digital Audit Log`,
      columns,
      data,
      `${this.role}_Audit_Log_${new Date().getTime()}`
    );
  }
}
