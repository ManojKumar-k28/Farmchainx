import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { LucideAngularModule } from 'lucide-angular';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { AddCropModalComponent } from '../components/add-crop-modal/add-crop-modal.component';
import { ToastService } from '../../core/services/toast.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-farmer-crops',
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule, AddCropModalComponent],
  template: `
    <div class="p-6 md:p-10 font-['Outfit'] min-h-screen bg-[#f8fafc]">
      
      <!-- HEADER -->
      <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-10">
        <div>
          <h1 class="text-4xl font-black text-slate-900 tracking-tight mb-2">My Digital Harvests</h1>
          <p class="text-slate-500 font-medium">Manage your crop inventory, register new harvests, and synchronize with the blockchain.</p>
        </div>
        <button (click)="openAddModal()" 
                class="px-8 py-4 bg-emerald-600 text-white rounded-2xl font-black uppercase tracking-widest text-xs shadow-xl shadow-emerald-900/20 hover:bg-emerald-700 hover:scale-[1.02] transition-all active:scale-95 flex items-center gap-3">
          <lucide-icon name="plus" class="w-4 h-4"></lucide-icon>
          Register New Crop
        </button>
      </div>

      <!-- SEARCH & FILTERS -->
      <div class="bg-white rounded-3xl p-6 mb-8 border border-slate-200/60 shadow-sm flex flex-wrap gap-4 items-center">
        <div class="flex-1 min-w-[300px] relative">
          <input type="text" [(ngModel)]="searchQuery" placeholder="Search by crop name or batch ID..." 
                 class="w-full pl-12 pr-6 py-4 bg-slate-50 border-none rounded-2xl text-sm font-medium focus:ring-2 focus:ring-emerald-500/20 outline-none transition-all" />
          <lucide-icon name="search" class="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5"></lucide-icon>
        </div>
        <select [(ngModel)]="statusFilter" class="px-6 py-4 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-700 focus:ring-2 focus:ring-emerald-500/20 outline-none cursor-pointer">
          <option value="ALL">All Status</option>
          <option value="SOWED">Sowed</option>
          <option value="PLANTED">Planted</option>
          <option value="GROWING">Growing</option>
          <option value="READY_FOR_HARVEST">Ready</option>
          <option value="HARVESTED">Harvested</option>
        </select>
        <button (click)="fetchCrops()" class="p-4 bg-slate-100 text-slate-600 rounded-2xl hover:bg-slate-200 transition-colors">
          <lucide-icon name="refresh-cw" class="w-5 h-5" [class.animate-spin]="loading"></lucide-icon>
        </button>
      </div>

      <!-- CROPS TABLE / GRID -->
      <div *ngIf="loading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <div *ngFor="let i of [1,2,3,4,5,6]" class="h-[400px] bg-slate-200 animate-pulse rounded-[32px]"></div>
      </div>

      <div *ngIf="!loading && filteredCrops.length === 0" class="bg-white rounded-[40px] p-20 text-center border-2 border-dashed border-slate-100">
         <div class="text-6xl mb-6">🏜️</div>
         <h3 class="text-2xl font-black text-slate-900 mb-2">No Digital Assets Found</h3>
         <p class="text-slate-500 max-w-md mx-auto mb-10">Start by registering your first crop harvest to begin tracking its journey on the distributed ledger.</p>
         <button (click)="openAddModal()" class="px-10 py-4 bg-slate-900 text-white rounded-2xl font-black uppercase tracking-widest text-xs hover:bg-slate-800 transition-all">
           Create First Entry
         </button>
      </div>

      <div *ngIf="!loading && filteredCrops.length > 0" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <div *ngFor="let crop of filteredCrops" 
             class="group bg-white rounded-[32px] overflow-hidden border border-slate-200/60 shadow-sm hover:shadow-2xl hover:shadow-slate-200/50 transition-all duration-500 flex flex-col">
          
          <!-- IMAGE AREA -->
          <div class="h-56 relative overflow-hidden bg-slate-100">
            <img [src]="getImageUrl(crop)" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" (error)="onImgError($event)"/>
            <div class="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            
            <div class="absolute top-4 left-4">
              <span class="px-4 py-2 bg-white/90 backdrop-blur-md rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-900 shadow-xl shadow-black/5">
                {{ crop.cropType || 'Crop' }}
              </span>
            </div>

            <div class="absolute bottom-4 left-4 right-4 flex justify-between items-end transform translate-y-4 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-500">
                <div class="flex flex-col">
                   <span class="text-[9px] font-black text-white/70 uppercase tracking-widest">Global Batch ID</span>
                   <span class="text-xs font-mono font-bold text-white">{{ crop.batchId }}</span>
                </div>
            </div>
          </div>

          <!-- DETAILS AREA -->
          <div class="p-8 flex-1 flex flex-col justify-between">
            <div>
              <div class="flex justify-between items-start mb-4">
                <h3 class="text-xl font-black text-slate-900 tracking-tight leading-tight group-hover:text-emerald-700 transition-colors">{{ crop.cropName || 'Unnamed Batch' }}</h3>
                <span class="px-3 py-1 bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase rounded-lg border border-emerald-100">
                  {{ crop.status }}
                </span>
              </div>
              
              <div class="grid grid-cols-2 gap-6 mb-8">
                <div>
                  <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Quantity Managed</p>
                  <p class="text-sm font-black text-slate-800">{{ crop.quantity }} KG</p>
                </div>
                <div>
                  <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Expected Market Price</p>
                  <p class="text-sm font-black text-emerald-600">₹{{ crop.price | number:'1.0-0' }}</p>
                </div>
              </div>

              <div class="space-y-4 mb-8">
                  <div class="flex justify-between text-[10px] font-bold">
                      <span class="text-slate-400 uppercase tracking-tighter">Harvest Protocol Progress</span>
                      <span class="text-slate-900">{{ getStatusProgress(crop.status) }}%</span>
                  </div>
                  <div class="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                      <div class="h-full bg-emerald-500 transition-all duration-1000" [style.width]="getStatusProgress(crop.status) + '%'"></div>
                  </div>
              </div>
            </div>

            <div class="flex gap-3 pt-6 border-t border-slate-100">
               <button (click)="editCrop(crop)" class="flex-1 py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all active:scale-95 flex items-center justify-center gap-2">
                 <lucide-icon name="edit-3" class="w-3.5 h-3.5"></lucide-icon>
                 Modify
               </button>
               <button (click)="deleteCrop(crop.cropId)" class="p-3 bg-red-50 text-red-600 border border-red-100 rounded-xl hover:bg-red-600 hover:text-white transition-all active:scale-95 group/btn">
                 <lucide-icon name="trash-2" class="w-4 h-4"></lucide-icon>
               </button>
            </div>
          </div>
        </div>
      </div>

    </div>

    <!-- ADD/EDIT MODAL -->
    <app-add-crop-modal *ngIf="showAddCropModal"
      [farmerId]="currentFarmerId"
      [crop]="selectedCrop"
      (close)="showAddCropModal = false"
      (cropAdded)="onCropAdded($event)">
    </app-add-crop-modal>
  `
})
export class FarmerCropsComponent implements OnInit {

  crops: any[] = [];
  loading = true;
  showAddCropModal = false;
  selectedCrop: any = null;
  currentFarmerId: string = '';

  searchQuery = '';
  statusFilter = 'ALL';

  constructor(private http: HttpClient, private auth: AuthService) { }

  ngOnInit(): void {
    const user = this.auth.user;
    this.currentFarmerId = user?.id || user?.userId || user?.farmerId;
    this.fetchCrops();
  }

  fetchCrops() {
    if (!this.currentFarmerId) return;
    this.loading = true;
    this.http.get<any>(`${environment.apiUrl}/crops?farmerId=${this.currentFarmerId}&t=${new Date().getTime()}`)
      .subscribe({
        next: (res) => {
          this.crops = res?.data || (Array.isArray(res) ? res : []);
          this.loading = false;
        },
        error: (err) => {
          console.error('Failed to fetch crops', err);
          this.loading = false;
        }
      });
  }

  get filteredCrops() {
    return this.crops.filter(c => {
      const matchesSearch = !this.searchQuery || 
        (c.cropName && c.cropName.toLowerCase().includes(this.searchQuery.toLowerCase())) ||
        (c.batchId && c.batchId.toLowerCase().includes(this.searchQuery.toLowerCase()));
      
      const matchesStatus = this.statusFilter === 'ALL' || c.status === this.statusFilter;
      
      return matchesSearch && matchesStatus;
    });
  }

  getImageUrl(crop: any): string {
    const imgPath = crop.cropImageUrl || crop.imagePath;
    if (!imgPath) return 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=800&q=80';
    if (imgPath.startsWith('http')) return imgPath;
    const base = environment.apiUrl.split('/api/')[0];
    const path = imgPath.startsWith('/') ? imgPath : `/${imgPath}`;
    return `${base}${encodeURI(path)}`;
  }

  onImgError(event: any) {
    event.target.src = 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?q=80&w=2070&auto=format&fit=crop';
  }

  getStatusProgress(status: string): number {
    const s = status?.toUpperCase();
    switch (s) {
      case 'SOWED': return 25;
      case 'PLANTED': return 40;
      case 'GROWING': return 65;
      case 'READY_FOR_HARVEST': return 85;
      case 'HARVESTED': return 100;
      case 'LISTED': return 100;
      case 'SOLD': return 100;
      default: return 10;
    }
  }

  openAddModal() {
    this.selectedCrop = null;
    this.showAddCropModal = true;
  }

  editCrop(crop: any) {
    this.selectedCrop = crop;
    this.showAddCropModal = true;
  }

  deleteCrop(id: any) {
    if (!confirm('Are you sure you want to delete this crop asset?')) return;
    this.http.delete(`${environment.apiUrl}/crops/${id}`).subscribe({
      next: () => {
        this.fetchCrops();
      },
      error: (err) => alert('Failed to delete crop')
    });
  }

  onCropAdded(data: any) {
    // Keep modal open to show QR code and success
    this.fetchCrops();
  }
}
