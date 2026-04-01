import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReportService, ReportResponse, ChartData } from '../../core/services/report.service';
import { 
  LucideAngularModule, 
  Users, 
  ShoppingBag, 
  TrendingUp, 
  PieChart, 
  BarChart3, 
  Activity, 
  ShieldCheck, 
  Globe, 
  ArrowUpRight,
  Database,
  RefreshCw
} from 'lucide-angular';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartOptions, ChartType } from 'chart.js';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, LucideAngularModule, BaseChartDirective],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.css']
})
export class AdminDashboardComponent implements OnInit {
  loading = signal<boolean>(true);
  report = signal<ReportResponse | null>(null);
  lastRefreshed = signal<Date>(new Date());
  
  // Navigation State
  activeTab = signal<'OVERVIEW' | 'USERS' | 'REPORTS'>('OVERVIEW');

  // User Management Signals
  allUsers = signal<any[]>([]);
  searchQuery = signal<string>('');
  selectedRoleFilter = signal<string>('All Roles');

  // Computed Users
  filteredUsers = computed(() => {
    let users = this.allUsers();
    const search = this.searchQuery().toLowerCase();
    const role = this.selectedRoleFilter();
    
    if (search) {
      users = users.filter(u => u.name?.toLowerCase().includes(search) || u.email?.toLowerCase().includes(search));
    }
    if (role !== 'All Roles') {
      users = users.filter(u => u.role?.toUpperCase() === role.toUpperCase());
    }
    return users;
  });

  // Stat Counts (Simplified from keyMetrics)
  activeCount = computed(() => this.totalUsers());

  // Category Filtering
  selectedCategory = signal<string>('All Categories');
  categories = signal<string[]>(['All Categories', 'Tomatoes', 'Wheat', 'Rice', 'Potatoes', 'Corn']);

  // Key Metrics Computed for simpler template access
  totalUsers = computed(() => this.report()?.keyMetrics?.['userCount'] || 0);
  adminCount = computed(() => this.report()?.keyMetrics?.['adminCount'] || 0);
  totalCrops = computed(() => this.report()?.keyMetrics?.['cropCount'] || 0);
  avgGrowth = computed(() => '12.5%'); // Placeholder for dynamic growth if available

  // Premium Chart Configs
  userChartConfig: ChartConfiguration = {
    type: 'line',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: { display: false },
        y: { display: false, beginAtZero: true }
      },
      elements: {
        line: { tension: 0.45, borderWidth: 3, borderColor: '#6366f1', fill: true, backgroundColor: 'rgba(99, 102, 241, 0.05)' },
        point: { radius: 0, hoverRadius: 6, backgroundColor: '#6366f1' }
      }
    }
  };

  revenueChartConfig: ChartConfiguration = {
    type: 'line',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: '#0f172a' }
      },
      scales: {
        x: { grid: { display: false }, ticks: { font: { size: 10, weight: 'bold' } } },
        y: { grid: { color: '#f1f5f9' }, ticks: { font: { size: 10 } } }
      },
      elements: {
        line: { tension: 0.4, borderWidth: 4, borderColor: '#10b981', fill: true, backgroundColor: 'rgba(16, 185, 129, 0.1)' },
        point: { radius: 4, hoverRadius: 8, backgroundColor: '#10b981', borderColor: 'white', borderWidth: 2 }
      }
    }
  };

  orderChartConfig: ChartConfiguration<'doughnut'> = {
    type: 'doughnut',
    data: { 
      labels: [], 
      datasets: [{
        data: [],
        backgroundColor: ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'],
        borderWidth: 0,
        hoverOffset: 25,
        cutout: '80%'
      } as any] 
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          padding: 12,
          bodyFont: { family: 'DM Sans', weight: 'bold' },
          cornerRadius: 12
        }
      }
    }
  };

  volumeChartConfig: ChartConfiguration = {
    type: 'bar',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { 
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          padding: 12,
          bodyFont: { family: 'DM Sans', weight: 'bold' },
          titleFont: { family: 'DM Sans', weight: 800 }
        }
      },
      scales: {
        x: { 
          grid: { display: false }, 
          ticks: { font: { family: 'DM Sans', size: 10, weight: 'bold' }, color: '#9ca3af' } 
        },
        y: { 
          border: { dash: [4, 4] },
          grid: { color: '#f1f5f9' }, 
          ticks: { font: { family: 'DM Sans', size: 10 }, color: '#9ca3af' } 
        }
      }
    }
  };

  constructor(
    private reportService: ReportService,
    private http: HttpClient
  ) { }

  ngOnInit() {
    this.loadAdminReport();
    this.loadUsers();
  }

  loadUsers() {
    this.http.get<any>(`${environment.apiUrl}/users`).subscribe({
      next: (res) => this.allUsers.set(res?.data || []),
      error: (err) => console.error('❌ Error fetching users:', err)
    });
  }

  toggleBlock(u: any) {
    const days = u.blocked ? null : prompt('Block for how many days? (Cancel for permanent)', '7');
    const url = `${environment.apiUrl}/users/block/${u.id}${days ? '?days=' + days : ''}`;
    this.http.post(url, {}).subscribe({
      next: () => this.loadUsers(),
      error: (err) => console.error('❌ Block/unblock failed:', err)
    });
  }

  deleteUser(id: string) {
    if (confirm('Permanently delete this user?')) {
      this.http.delete(`${environment.apiUrl}/users/${id}`).subscribe({
        next: () => this.loadUsers(),
        error: (err) => console.error('❌ Delete failed:', err)
      });
    }
  }

  async loadAdminReport() {
    this.loading.set(true);
    try {
      this.reportService.getAdminReport().subscribe({
        next: (res) => {
          if (res) {
            this.report.set(res);
            this.initCharts(res.charts);
            this.lastRefreshed.set(new Date());
          }
          this.loading.set(false);
        },
        error: (err) => {
          console.error('❌ Error loading admin report:', err);
          this.loading.set(false);
        }
      });
    } catch (err) {
      this.loading.set(false);
    }
  }

  private initCharts(charts: ChartData[]) {
    charts.forEach(chart => {
      if (chart.id === 'user_trend') {
        this.userChartConfig.data = {
          labels: chart.labels,
          datasets: [{
            label: 'Users',
            data: chart.datasets[0].data,
          }]
        };
      } else if (chart.id === 'role_distribution') {
        this.orderChartConfig.data.labels = chart.labels;
        this.orderChartConfig.data.datasets[0].data = chart.datasets[0].data;
      } else if (chart.id === 'financial_performance') {
        this.revenueChartConfig.data = {
          labels: chart.labels,
          datasets: [{
            label: 'Profit (₹)',
            data: chart.datasets[0].data,
          }]
        };
      } else if (chart.id === 'peak_sales') {
        this.volumeChartConfig.data = {
          labels: chart.labels,
          datasets: [{
            label: 'Quantity (kg)',
            data: chart.datasets[0].data,
            backgroundColor: '#8b5cf6',
            borderRadius: 8,
            maxBarThickness: 40
          }]
        };
      }
    });
  }

  getDatasetColor(index: number): string {
    const colors = (this.orderChartConfig.data.datasets[0].backgroundColor as string[]);
    return colors && colors[index] ? colors[index] : '#cbd5e1';
  }

  setCategory(cat: string) {
    this.selectedCategory.set(cat);
    this.refresh();
  }

  isAfterNow(date: any): boolean {
    if (!date) return false;
    return new Date(date) > new Date();
  }

  setActiveTab(tab: string) {
    this.activeTab.set(tab as any);
  }

  refresh() {
    this.loadAdminReport();
  }
}
