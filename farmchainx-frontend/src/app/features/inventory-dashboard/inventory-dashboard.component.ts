import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LucideAngularModule } from 'lucide-angular';
import { InventoryService, Crop } from '../../core/services/inventory.service';
import { CursorComponent } from '../../shared/components/cursor/cursor.component';
import { ParticlesComponent } from '../../shared/components/particles/particles.component';
import { CropCardComponent } from './crop-card.component';
import { FormsModule } from '@angular/forms';
import { trigger, transition, style, animate, query, stagger } from '@angular/animations';

import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration, ChartOptions, ChartType, Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-inventory-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    LucideAngularModule,
    CursorComponent,
    ParticlesComponent,
    CropCardComponent,
    FormsModule,
    BaseChartDirective
  ],
  animations: [
    trigger('listAnimation', [
      transition('* <=> *', [
        query(':enter', [
          style({ opacity: 0, transform: 'translateY(50px)' }),
          stagger('100ms', animate('600ms cubic-bezier(0.22, 1, 0.36, 1)', style({ opacity: 1, transform: 'translateY(0)' })))
        ], { optional: true })
      ])
    ])
  ],
  template: `
    <!-- MAIN CONTAINER -->
    <div class="flex h-screen bg-slate-950 text-white overflow-hidden relative cursor-none">
      
      <!-- BACKGROUND OVERLAYS -->
      <div class="animated-grid"></div>
      <app-particles></app-particles>
      <app-custom-cursor></app-custom-cursor>

      <!-- SIDEBAR -->
      <aside [class.w-72]="isSidebarOpen()" [class.w-20]="!isSidebarOpen()" 
             class="relative z-50 glass-effect border-r border-white/5 transition-all duration-500 flex flex-col items-center py-10 px-4">
        
        <div class="flex items-center space-x-3 mb-16 overflow-hidden">
          <div class="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <lucide-icon name="sprout" class="w-6 h-6 text-white"></lucide-icon>
          </div>
          <span *ngIf="isSidebarOpen()" class="text-xl font-black italic tracking-tighter">AGRI<span class="text-emerald-500">CORE</span></span>
        </div>

        <nav class="flex-1 w-full space-y-4">
          <div *ngFor="let item of menuItems" 
               class="flex items-center p-4 rounded-2xl cursor-pointer transition-all duration-300 group hover:bg-white/5"
               [ngClass]="{'bg-emerald-500/10 text-emerald-400': item.active}">
            <lucide-icon [name]="item.icon" class="w-6 h-6 group-hover:scale-110 transition-transform"></lucide-icon>
            <span *ngIf="isSidebarOpen()" class="ml-4 font-bold text-sm tracking-widest uppercase">{{ item.label }}</span>
          </div>
        </nav>

        <button (click)="toggleSidebar()" 
                class="w-10 h-10 rounded-full glass-effect flex items-center justify-center hover:bg-white/10 transition mt-auto">
          <lucide-icon [name]="isSidebarOpen() ? 'chevron-left' : 'chevron-right'" class="w-4 h-4"></lucide-icon>
        </button>
      </aside>

      <!-- MAIN CONTENT -->
      <main class="flex-1 flex flex-col overflow-y-auto relative z-10 px-8 py-10">
        
        <!-- TOPBAR -->
        <header class="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-16 animate-slide-up">
          <div>
            <h1 class="text-5xl font-black tracking-tighter italic">Crop <span class="text-emerald-500 underline decoration-slate-800 underline-offset-8">Inventory</span></h1>
            <p class="text-slate-400 font-bold mt-2 uppercase tracking-[0.2em] text-xs flex items-center">
              <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse mr-2"></span>
              Real-time Global Node Sync active
            </p>
          </div>

          <div class="flex items-center space-x-6">
            <div class="relative w-72 lg:w-96">
              <lucide-icon name="search" class="absolute left-6 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4"></lucide-icon>
              <input type="text" [(ngModel)]="searchQuery" (input)="onSearch()"
                     placeholder="Search biological assets..." 
                     class="w-full bg-white/5 border border-white/10 rounded-full py-4 pl-14 pr-6 text-sm font-bold focus:outline-none focus:border-emerald-500/50 transition-all backdrop-blur-3xl">
            </div>
            
            <button class="w-14 h-14 rounded-2xl glass-effect flex items-center justify-center hover:bg-emerald-500/10 transition group">
              <lucide-icon name="sliders" class="w-5 h-5 text-slate-400 group-hover:text-emerald-400"></lucide-icon>
            </button>
          </div>
        </header>

        <!-- ANALYTICS PREVIEW -->
        <div class="grid lg:grid-cols-3 gap-8 mb-16 animate-slide-up" style="animation-delay: 0.1s">
          <div class="lg:col-span-2 premium-card p-10 h-80 relative overflow-hidden">
            <div class="relative z-10 h-full flex flex-col">
              <h3 class="text-xs font-black uppercase tracking-[0.2em] text-emerald-500 mb-6 font-bold italic">Global Supply Analytics</h3>
              <div class="flex-1">
                <canvas baseChart [data]="lineChartData" [options]="lineChartOptions" [type]="'line'"></canvas>
              </div>
            </div>
            <div class="absolute -right-20 -bottom-20 w-80 h-80 bg-emerald-500/5 rounded-full blur-[100px]"></div>
          </div>

          <div class="premium-card p-10 h-80 flex flex-col justify-center items-center text-center relative overflow-hidden group">
            <div class="relative z-10">
              <div class="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                <lucide-icon name="trending-up" class="w-8 h-8 text-emerald-500"></lucide-icon>
              </div>
              <h3 class="text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 mb-2">Total Node Value</h3>
              <p class="text-5xl font-black italic tracking-tighter text-white">₹4.2M</p>
              <div class="mt-6 flex items-center justify-center text-emerald-400 text-xs font-bold">
                <lucide-icon name="chevron-up" class="w-4 h-4 mr-1"></lucide-icon>
                +24.8% <span class="text-slate-500 ml-2">since last block</span>
              </div>
            </div>
            <div class="absolute inset-0 bg-gradient-to-br from-emerald-500/5 to-transparent"></div>
          </div>
        </div>

        <!-- DASHBOARD GRID -->
        <div class="grid lg:grid-cols-3 xl:grid-cols-4 gap-8 pb-32" [@listAnimation]="filteredCrops().length">
          <app-crop-card *ngFor="let crop of filteredCrops()" 
                         [crop]="crop" 
                         (buy)="handlePurchase(crop, $event)">
          </app-crop-card>
        </div>

        <div *ngIf="filteredCrops().length === 0" class="flex-1 flex flex-col items-center justify-center opacity-30 mt-20">
          <lucide-icon name="search-x" class="w-20 h-20 mb-6"></lucide-icon>
          <p class="text-xl font-black uppercase tracking-widest italic">No assets match your query</p>
        </div>

      </main>

      <!-- NOTIFICATIONS -->
      <div class="fixed bottom-10 right-10 z-[100] space-y-4">
        <div *ngFor="let n of toasts()" 
             class="glass-effect rounded-[2rem] p-6 pr-10 min-w-[300px] border border-white/10 animate-slide-up flex items-center space-x-4">
          <div [ngClass]="n.type === 'success' ? 'bg-emerald-500' : 'bg-rose-500'" 
               class="w-10 h-10 rounded-full flex items-center justify-center shadow-lg">
            <lucide-icon [name]="n.type === 'success' ? 'check' : 'alert-circle'" class="w-5 h-5"></lucide-icon>
          </div>
          <div>
            <p class="text-xs font-black uppercase tracking-widest text-slate-400">{{ n.title }}</p>
            <p class="text-sm font-bold text-white">{{ n.message }}</p>
          </div>
        </div>
      </div>

    </div>
  `
})
export class InventoryDashboardComponent implements OnInit {
  isSidebarOpen = signal(true);
  searchQuery = '';

  crops = signal<Crop[]>([]);
  filteredCrops = computed(() => {
    const q = this.searchQuery.toLowerCase();
    return this.crops().filter(c =>
      (c.cropName || '').toLowerCase().includes(q) ||
      (c.cropType || '').toLowerCase().includes(q)
    );
  });

  toasts = signal<any[]>([]);

  // CHART DATA
  public lineChartData: ChartConfiguration['data'] = {
    datasets: [
      {
        data: [65, 59, 80, 81, 56, 55, 40],
        label: 'Supply Volume',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        borderColor: '#10b981',
        pointBackgroundColor: '#10b981',
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: '#10b981',
        fill: 'origin',
        tension: 0.4
      }
    ],
    labels: ['January', 'February', 'March', 'April', 'May', 'June', 'July']
  };

  public lineChartOptions: ChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false }
    },
    scales: {
      y: { display: false },
      x: {
        grid: { display: false },
        ticks: { color: '#64748b', font: { family: 'Outfit', weight: 'bold' } }
      }
    }
  };

  menuItems = [
    { label: 'Overview', icon: 'layout-dashboard', active: true },
    { label: 'Inventory', icon: 'package', active: false },
    { label: 'Logistics', icon: 'truck', active: false },
    { label: 'Blockchain', icon: 'database', active: false },
    { label: 'Analytical', icon: 'bar-chart-3', active: false },
    { label: 'Settings', icon: 'settings', active: false },
  ];

  constructor(private inventoryService: InventoryService) { }

  ngOnInit() {
    this.inventoryService.getCrops().subscribe((data: Crop[]) => {
      this.crops.set(data || []);
    });
  }

  toggleSidebar() {
    this.isSidebarOpen.set(!this.isSidebarOpen());
  }

  onSearch() {
  }

  handlePurchase(crop: Crop, quantity: number) {
    this.inventoryService.updateStock(crop.cropId, quantity).subscribe((success: boolean) => {
      if (success) {
        this.addToast('success', 'Transaction Verified', `Acquired ${quantity}kg of ${crop.cropName} successfully.`);
      } else {
        this.addToast('error', 'Execution Error', `Insufficient supply available for ${crop.cropName}.`);
      }
    });
  }

  addToast(type: 'success' | 'error', title: string, message: string) {
    const id = Date.now();
    this.toasts.update(t => [...t, { id, type, title, message }]);
    setTimeout(() => {
      this.toasts.update(t => t.filter(x => x.id !== id));
    }, 4500);
  }
}
