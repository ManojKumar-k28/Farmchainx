import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-farmer-history',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="p-4 md:p-8 space-y-8 animate-slide-up bg-[#f8fafc] min-h-screen">
      <!-- HEADER -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 class="text-3xl font-black text-slate-900 tracking-tighter">Operational History</h1>
          <p class="text-slate-500 font-bold text-sm mt-1 uppercase tracking-widest">Global Trace Log — Node {{ auth.user?.id }}</p>
        </div>
        <div class="flex items-center gap-4">
          <!-- View toggle -->
          <div class="flex bg-white border-2 border-slate-200 rounded-2xl overflow-hidden">
            <button (click)="viewMode = 'traces'" 
              [ngClass]="viewMode === 'traces' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-50'"
              class="px-5 py-3 font-black text-xs uppercase tracking-widest transition-all">
              Trace Logs
            </button>
            <button (click)="viewMode = 'crops'; loadCrops()" 
              [ngClass]="viewMode === 'crops' ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-50'"
              class="px-5 py-3 font-black text-xs uppercase tracking-widest transition-all">
              Listed Crops
            </button>
          </div>
          <button (click)="fetchHistory(); loadCrops()" class="px-6 py-3 bg-white border-2 border-slate-200 rounded-2xl font-black text-xs uppercase tracking-widest text-slate-600 hover:bg-slate-50 transition-all">
            Refresh Logs
          </button>
        </div>
      </div>

      <!-- STATS -->
      <div class="grid grid-cols-2 md:grid-cols-5 gap-6">
        <div class="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm relative overflow-hidden group">
          <div class="absolute -right-4 -top-4 w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center text-xl opacity-0 group-hover:opacity-100 transition-all">📈</div>
          <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Total Events</p>
          <p class="text-2xl font-black text-slate-900 mt-2">{{ history.length }}</p>
        </div>
        <div class="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm relative overflow-hidden group">
          <div class="absolute -right-4 -top-4 w-12 h-12 bg-sky-50 rounded-full flex items-center justify-center text-xl opacity-0 group-hover:opacity-100 transition-all">🌱</div>
          <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Batches Sowed</p>
          <p class="text-2xl font-black text-slate-900 mt-2">{{ countStatus('SOWED') }}</p>
        </div>
        <div class="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm relative overflow-hidden group">
          <div class="absolute -right-4 -top-4 w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center text-xl opacity-0 group-hover:opacity-100 transition-all">🌾</div>
          <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Yields Harvested</p>
          <p class="text-2xl font-black text-slate-900 mt-2">{{ countStatus('HARVESTED') }}</p>
        </div>
        <div class="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm relative overflow-hidden group">
          <div class="absolute -right-4 -top-4 w-12 h-12 bg-purple-50 rounded-full flex items-center justify-center text-xl opacity-0 group-hover:opacity-100 transition-all">🛒</div>
          <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Market Listings</p>
          <p class="text-2xl font-black text-slate-900 mt-2">{{ countStatus('LISTED') }}</p>
        </div>
        <div class="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm relative overflow-hidden group">
          <div class="absolute -right-4 -top-4 w-12 h-12 bg-green-50 rounded-full flex items-center justify-center text-xl opacity-0 group-hover:opacity-100 transition-all">🌿</div>
          <p class="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active Crops</p>
          <p class="text-2xl font-black text-slate-900 mt-2">{{ crops.length }}</p>
        </div>
      </div>

      <!-- TRACE LOG TABLE -->
      <div *ngIf="viewMode === 'traces'" class="bg-white rounded-[3rem] border border-slate-100 shadow-xl overflow-hidden relative">
        <div class="overflow-x-auto">
          <table class="w-full text-left">
            <thead>
              <tr class="bg-slate-50/50">
                <th class="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Timestamp</th>
                <th class="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Operation</th>
                <th class="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Entity Batch</th>
                <th class="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Geography</th>
                <th class="px-8 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Result</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-50">
              <tr *ngFor="let ev of history" class="hover:bg-slate-50/80 transition-all group">
                <td class="px-8 py-6">
                  <p class="text-[11px] font-black text-slate-900">{{ ev.timestamp | date:'medium' }}</p>
                  <p class="text-[9px] text-slate-400 font-bold uppercase mt-1">{{ formatHistoryDate(ev.timestamp) }}</p>
                </td>
                <td class="px-8 py-6">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-lg shadow-sm group-hover:bg-white transition-all">
                      {{ getEventIcon(ev.status) }}
                    </div>
                    <span class="text-xs font-black text-slate-700 uppercase tracking-tight">{{ ev.status }}</span>
                  </div>
                </td>
                <td class="px-8 py-6">
                  <span class="px-4 py-2 rounded-xl bg-slate-900 text-white text-[10px] font-black tracking-widest group-hover:bg-emerald-700 transition-colors">
                    #{{ ev.batchId }}
                  </span>
                </td>
                <td class="px-8 py-6">
                  <div class="flex items-center gap-2 text-slate-500">
                    <span class="text-sm">📍</span>
                    <span class="text-xs font-bold leading-tight line-clamp-1 max-w-[150px]">{{ ev.location || 'N/A' }}</span>
                  </div>
                </td>
                <td class="px-8 py-6">
                  <span class="text-[10px] font-black px-3 py-1 bg-emerald-50 text-emerald-700 rounded-full border border-emerald-100 uppercase tracking-widest">
                    Verified
                  </span>
                </td>
              </tr>
              <tr *ngIf="history.length === 0">
                <td colspan="5" class="px-8 py-20 text-center">
                   <div class="text-4xl mb-4">📜</div>
                   <p class="text-slate-400 font-black text-sm uppercase tracking-widest">No operation logs found for this identity</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- LISTED CROPS TABLE -->
      <div *ngIf="viewMode === 'crops'" class="bg-white rounded-[3rem] border border-slate-100 shadow-xl overflow-hidden relative">
        <div class="px-8 py-6 bg-slate-50/50 border-b border-slate-100 flex items-center justify-between">
          <h2 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
            <span class="w-2 h-2 rounded-full bg-emerald-400"></span> Your Listed Crops
          </h2>
          <span class="text-[10px] font-black text-slate-400 uppercase tracking-widest">{{ crops.length }} total</span>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left">
            <thead>
              <tr class="bg-slate-50/30">
                <th class="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Image</th>
                <th class="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Crop Name</th>
                <th class="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Batch ID</th>
                <th class="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Type</th>
                <th class="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Qty</th>
                <th class="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Price</th>
                <th class="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                <th class="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Grade</th>
                <th class="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Location</th>
                <th class="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Listed On</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-50">
              <tr *ngFor="let crop of listedCrops" class="hover:bg-slate-50/80 transition-all group">
                <td class="px-8 py-5">
                  <div class="w-12 h-12 rounded-xl bg-slate-100 overflow-hidden shadow-sm">
                    <img *ngIf="crop.cropImageUrl" [src]="getFullImageUrl(crop.cropImageUrl)" class="w-full h-full object-cover">
                    <div *ngIf="!crop.cropImageUrl" class="w-full h-full flex items-center justify-center text-xl">🌾</div>
                  </div>
                </td>
                <td class="px-8 py-5">
                  <p class="text-sm font-black text-slate-900">{{ crop.cropName }}</p>
                  <p *ngIf="crop.variety" class="text-[9px] text-slate-400 font-bold uppercase mt-0.5">{{ crop.variety }}</p>
                </td>
                <td class="px-8 py-5">
                  <span class="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-[9px] font-black tracking-widest group-hover:bg-emerald-700 transition-colors">
                    #{{ crop.batchId }}
                  </span>
                </td>
                <td class="px-8 py-5">
                  <span class="text-xs font-bold text-slate-600 uppercase">{{ crop.cropType }}</span>
                </td>
                <td class="px-8 py-5">
                  <span class="text-xs font-black text-slate-900">{{ crop.quantity }}</span>
                </td>
                <td class="px-8 py-5">
                  <span class="text-xs font-black text-emerald-700">₹{{ crop.price | number:'1.0-0' }}</span>
                </td>
                <td class="px-8 py-5">
                  <span class="text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest border"
                    [ngClass]="{
                      'bg-emerald-50 text-emerald-700 border-emerald-100': crop.status === 'PLANTED' || crop.status === 'SOWED',
                      'bg-amber-50 text-amber-700 border-amber-100': crop.status === 'HARVESTED',
                      'bg-purple-50 text-purple-700 border-purple-100': crop.status === 'LISTED' || crop.status === 'ACTIVE',
                      'bg-slate-50 text-slate-600 border-slate-200': !['PLANTED','SOWED','HARVESTED','LISTED','ACTIVE'].includes(crop.status)
                    }">
                    {{ crop.status }}
                  </span>
                </td>
                <td class="px-8 py-5">
                  <div class="flex items-center gap-1.5">
                    <span *ngIf="crop.qualityGrade" class="text-xs font-black" 
                      [ngClass]="{
                        'text-emerald-600': crop.qualityGrade === 'A' || crop.qualityGrade === 'PREMIUM',
                        'text-sky-600': crop.qualityGrade === 'B' || crop.qualityGrade === 'STANDARD',
                        'text-amber-600': crop.qualityGrade === 'C' || crop.qualityGrade === 'ECONOMY'
                      }">
                      {{ crop.qualityGrade }}
                    </span>
                    <span *ngIf="crop.aiConfidenceScore" class="text-[9px] text-slate-400 font-bold">({{ crop.aiConfidenceScore | number:'1.0-0' }}%)</span>
                    <span *ngIf="!crop.qualityGrade" class="text-[10px] text-slate-400 font-bold">—</span>
                  </div>
                </td>
                <td class="px-8 py-5">
                  <div class="flex items-center gap-1.5 text-slate-500">
                    <span class="text-sm">📍</span>
                    <span class="text-[10px] font-bold leading-tight line-clamp-2 max-w-[120px]">{{ crop.location || 'N/A' }}</span>
                  </div>
                </td>
                <td class="px-8 py-5">
                  <p class="text-[11px] font-black text-slate-900">{{ crop.createdAt | date:'mediumDate' }}</p>
                  <p class="text-[9px] text-slate-400 font-bold mt-0.5">{{ crop.createdAt | date:'shortTime' }}</p>
                </td>
              <tr *ngIf="listedCrops.length === 0 && !cropsLoading">
                <td colspan="10" class="px-8 py-20 text-center">
                   <div class="text-4xl mb-4">🌿</div>
                   <p class="text-slate-400 font-black text-sm uppercase tracking-widest">No active listings found</p>
                   <p class="text-slate-300 text-xs mt-2">Crops marked as 'LISTED' or 'ACTIVE' will appear here.</p>
                </td>
              </tr>
              <tr *ngIf="cropsLoading">
                <td colspan="10" class="px-8 py-20 text-center">
                   <div class="w-8 h-8 border-3 border-slate-200 border-t-emerald-500 rounded-full animate-spin mx-auto mb-4"></div>
                   <p class="text-slate-400 font-black text-xs uppercase tracking-widest">Loading crop data...</p>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class FarmerHistoryComponent implements OnInit {
  history: any[] = [];
  crops: any[] = [];
  loading = true;
  cropsLoading = false;
  viewMode: 'traces' | 'crops' = 'traces';

  get listedCrops() {
    return this.crops.filter(c => c.status === 'LISTED' || c.status === 'ACTIVE');
  }

  constructor(
    public auth: AuthService,
    private http: HttpClient,
    private cd: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.fetchHistory();
    this.loadCrops();
  }

  fetchHistory() {
    const id = this.auth.currentUserId;
    console.log('[FarmerHistory] Attempting to fetch logs for identity:', id);
    if (!id) {
      console.warn('[FarmerHistory] No active network identity detected.');
      return;
    }

    this.loading = true;
    this.http.get<any>(`${environment.apiUrl}/batches/farmer/${id}/history`).subscribe({
      next: (res) => {
        this.history = res?.data || (Array.isArray(res) ? res : []);
        this.loading = false;
        this.cd.detectChanges();
      },
      error: (err) => {
        console.error('History fetch failed', err);
        this.loading = false;
        this.cd.detectChanges();
      }
    });
  }

  loadCrops() {
    const id = this.auth.currentUserId;
    if (!id) return;

    this.cropsLoading = true;
    this.http.get<any>(`${environment.apiUrl}/crops`, { params: { farmerId: id } }).subscribe({
      next: (res) => {
        this.crops = res?.data || (Array.isArray(res) ? res : []);
        this.cropsLoading = false;
        this.cd.detectChanges();
      },
      error: (err) => {
        console.error('Crops fetch failed', err);
        this.cropsLoading = false;
        this.cd.detectChanges();
      }
    });
  }

  getFullImageUrl(path: string): string {
    if (!path) return '';
    if (path.startsWith('http')) return path;
    const base = environment.apiUrl.split('/api/')[0];
    return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
  }

  getEventIcon(status: string): string {
    const s = status?.toUpperCase();
    if (s.includes('SOWED')) return '🌱';
    if (s.includes('HARVESTED')) return '🌾';
    if (s.includes('APPROVED')) return '✅';
    if (s.includes('REJECTED')) return '❌';
    if (s.includes('LISTED')) return '🛒';
    return '📦';
  }

  countStatus(status: string): number {
    return this.history.filter(h => h.status?.toUpperCase().includes(status)).length;
  }

  formatHistoryDate(ts: string): string {
    if (!ts) return 'Unknown';
    const date = new Date(ts);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);

    if (mins < 1) return 'JUST NOW';
    if (mins < 60) return `${mins} MINS AGO`;
    if (hours < 24) return `${hours} HOURS AGO`;
    if (days === 1) return 'YESTERDAY';
    return `${days} DAYS AGO`;
  }
}
