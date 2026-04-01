import { Component, OnInit } from '@angular/core';
import { Router, RouterModule } from '@angular/router';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { ReportService, ReportResponse, ChartData } from '../../core/services/report.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { environment } from '../../../environments/environment';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { LucideAngularModule } from 'lucide-angular';
import { CropTranslationPipe } from '../../core/pipes/crop-translation.pipe';

@Component({
  standalone: true,
  selector: 'app-consumer-dashboard',
  templateUrl: './consumer-dashboard.component.html',
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    HttpClientModule,
    CropTranslationPipe,
    BaseChartDirective,
    LucideAngularModule
  ]
})
export class ConsumerDashboardComponent implements OnInit {

  user: any;
  currentLang: any;

  get buyerId(): string {
    return this.user?.id || this.user?.userId || this.user?.buyerId || '';
  }

  cart: any[] = [];
  cartCount = 0;

  recentOrders: any[] = [];
  ordersLoading = true;

  // New Analytical Data
  report: ReportResponse | null = null;
  
  // Chart Configs
  spendingChartConfig: ChartConfiguration = {
    type: 'bar',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true } }
    }
  };

  categoryChartConfig: ChartConfiguration = {
    type: 'pie',
    data: { labels: [], datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' } }
    }
  };

  private readonly CART_KEY = 'cart';

  constructor(
    private auth: AuthService,
    private http: HttpClient,
    public router: Router,
    private langService: LanguageService,
    private reportService: ReportService
  ) {
    this.currentLang = this.langService.currentLanguage;
  }

  t(key: string): string {
    return this.langService.translate(key);
  }

  ngOnInit(): void {
    this.user = this.auth.user;

    if (!this.user) {
      this.router.navigate(['/login'], { replaceUrl: true });
      return;
    }

    if (this.user.role !== 'BUYER' && this.user.role !== 'CONSUMER') {
      this.router.navigate(['/'], { replaceUrl: true });
      return;
    }

    this.loadCart();
    
    // Auto-refresh user profile (wallet balance, etc.)
    this.auth.refreshUser().then(u => {
       if (u) this.user = u;
       this.fetchRecentOrders();
       this.fetchConsumerAnalytics();
    });
  }

  fetchConsumerAnalytics() {
    const id = this.auth.currentUserId;
    if (!id) return;

    this.reportService.getConsumerReport(id).subscribe({
      next: res => {
        this.report = res;
        this.initCharts(res.charts);
      },
      error: err => console.error('❌ Error fetching consumer analytics:', err)
    });
  }

  private initCharts(charts: ChartData[]) {
    charts.forEach(chart => {
      if (chart.id === 'spending') {
        this.spendingChartConfig.data = {
          labels: chart.labels,
          datasets: [{
            label: 'Spent (₹)',
            data: chart.datasets[0].data,
            backgroundColor: '#3b82f6',
            borderRadius: 8
          }]
        };
      } else if (chart.id === 'categories') {
        this.categoryChartConfig.data = {
          labels: chart.labels,
          datasets: [{
            data: chart.datasets[0].data,
            backgroundColor: ['#10b981', '#3b82f6', '#fbbf24', '#ef4444', '#a855f7']
          }]
        };
      }
    });
  }

  fetchRecentOrders() {
    this.ordersLoading = true;
    const id = this.auth.currentUserId;
    if (!id) return;

    const url = `${environment.apiUrl}/orders/recent?consumerId=${id}&t=${new Date().getTime()}`;
    this.http.get<any>(url).subscribe({
      next: (res) => {
        this.recentOrders = res?.data || [];
        this.ordersLoading = false;
      },
      error: () => {
        this.ordersLoading = false;
      }
    });
  }

  loadCart() {
    const savedCart = localStorage.getItem(this.CART_KEY);
    const rawCart = savedCart ? JSON.parse(savedCart) : [];

    const BASE_IMAGE_URL = environment.apiUrl.split('/api/')[0];

    this.cart = rawCart.map((item: any) => {
      let img = item.image || item.cropImageUrl;
      if (img && !img.startsWith('http') && !img.startsWith('data:')) {
        img = `${BASE_IMAGE_URL}${img.startsWith('/') ? img : '/' + img}`;
      }
      return {
        listingId: item.listingId,
        name: item.name || item.cropName || 'Unknown Product',
        price: item.price,
        image: img,
        quantity: item.quantity || 1
      };
    });

    this.syncCart();
  }

  addToCart(product: any) {
    const index = this.cart.findIndex(
      item => item.listingId === product.listingId
    );

    if (index !== -1) {
      this.cart[index].quantity += 1;
    } else {
      this.cart.push({
        listingId: product.listingId,
        name: product.cropName,
        price: product.price,
        image: product.cropImageUrl,
        quantity: 1
      });
    }

    this.syncCart();
  }

  removeFromCart(index: number) {
    this.cart.splice(index, 1);
    this.syncCart();
  }

  clearCart() {
    this.cart = [];
    localStorage.removeItem(this.CART_KEY);
    this.cartCount = 0;
  }

  private syncCart() {
    localStorage.setItem(this.CART_KEY, JSON.stringify(this.cart));
    this.cartCount = this.cart.reduce(
      (sum, item) => sum + item.quantity, 0
    );
  }

  goToCart() {
    this.router.navigate(['/consumer/cart']);
  }

  go(path: string) {
    this.router.navigate([path]);
  }

  openAIAssistant() {
    this.router.navigate(['/consumer/ai-assistant'])
      .catch(() => window.location.href = '/consumer/ai-assistant');
  }
}
