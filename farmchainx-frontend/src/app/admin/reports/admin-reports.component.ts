// src/app/admin/reports/admin-reports.component.ts
import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartOptions, ChartType } from 'chart.js';
import { ReportService, ReportResponse, ChartData } from '../../core/services/report.service';

@Component({
  selector: 'app-admin-reports',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, BaseChartDirective],
  templateUrl: './admin-reports.component.html',
  styleUrls: ['./admin-reports.component.css']
})
export class AdminReportsComponent implements OnInit {
  loading = signal(true);
  report = signal<ReportResponse | null>(null);

  // Common Options
  commonOptions: ChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: '#0f172a',
        padding: 12,
        bodyFont: { family: 'DM Sans', weight: 'bold' }
      }
    },
    scales: {
      x: { grid: { display: false }, ticks: { font: { family: 'DM Sans', size: 10, weight: 'bold' } } },
      y: { border: { dash: [4, 4] }, grid: { color: '#f1f5f9' }, ticks: { font: { family: 'DM Sans', size: 10 } } }
    }
  };

  pieOptions: ChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { font: { family: 'DM Sans', size: 11, weight: 'bold' }, usePointStyle: true, padding: 20 } },
      tooltip: { backgroundColor: '#0f172a', padding: 12, bodyFont: { family: 'DM Sans', weight: 'bold' } }
    }
  };

  // Chart Configs
  userBarConfig: ChartConfiguration = {
    type: 'bar',
    data: { labels: [], datasets: [] },
    options: this.commonOptions
  };

  userPieConfig: ChartConfiguration = {
    type: 'pie',
    data: { labels: [], datasets: [] },
    options: this.pieOptions
  };

  cropBarConfig: ChartConfiguration = {
    type: 'bar',
    data: { labels: [], datasets: [] },
    options: this.commonOptions
  };

  constructor(private reportService: ReportService) {}

  ngOnInit(): void {
    this.refresh();
  }

  refresh(): void {
    this.loading.set(true);
    this.reportService.getAdminReport().subscribe({
      next: (res) => {
        if (res) {
          this.report.set(res);
          this.initCharts(res.charts);
        }
        this.loading.set(false);
      },
      error: (err) => {
        console.error('❌ Analytics Sync Failed:', err);
        this.loading.set(false);
      }
    });
  }

  private initCharts(charts: ChartData[]) {
    charts.forEach(chart => {
      // Map server charts to component chart configs
      switch (chart.id) {
        case 'user_trend':
          this.userBarConfig.data = {
            labels: chart.labels,
            datasets: [{
              label: 'Active Nodes',
              data: chart.datasets[0].data,
              backgroundColor: '#4f46e5',
              borderRadius: 8
            }]
          };
          break;
        case 'role_distribution':
          this.userPieConfig.data = {
            labels: chart.labels,
            datasets: [{
              data: chart.datasets[0].data,
              backgroundColor: ['#4f46e5', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'],
              borderWidth: 0
            }]
          };
          break;
        case 'peak_sales':
          this.cropBarConfig.data = {
            labels: chart.labels,
            datasets: [{
              label: 'Asset Volume',
              data: chart.datasets[0].data,
              backgroundColor: '#10b981',
              borderRadius: 8
            }]
          };
          break;
      }
    });
  }

  getPieColor(index: number): string {
    const colors = this.userPieConfig.data.datasets[0]?.backgroundColor as string[];
    return colors ? colors[index] : '#cbd5e1';
  }
}
