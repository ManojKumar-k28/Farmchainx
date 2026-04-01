import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { HttpClientModule, HttpClient } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { environment } from '../../core/services/../../../environments/environment';

const API = environment.apiUrl.split('/api/')[0];

@Component({
  selector: 'app-my-orders',
  standalone: true,
  imports: [CommonModule, HttpClientModule, DecimalPipe],
  template: `
    <div class="min-h-screen bg-slate-50 py-4 px-2 md:px-6">
      <div class="max-w-6xl mx-auto">
        <div class="flex items-center justify-between mb-6">
          <h1 class="text-2xl md:text-3xl font-extrabold text-slate-800">My Orders 📦</h1>
          <button (click)="fetchOrders()" class="text-sm bg-white border border-slate-200 px-3 py-1 rounded-full shadow-sm hover:bg-slate-50 transition">
            🔄 Refresh
          </button>
        </div>

        <!-- ERROR MESSAGE -->
        <div *ngIf="error" class="mb-4 p-4 bg-red-50 border border-red-200 rounded-2xl">
          <p class="text-red-600 font-medium">{{ error }}</p>
          <button (click)="fetchOrders()" class="mt-2 text-sm text-red-600 underline">
            Try Again
          </button>
        </div>

        <!-- LOADING STATE -->
        <div *ngIf="loading" class="flex flex-col items-center justify-center py-20 bg-white rounded-3xl shadow-sm border border-slate-100">
          <div class="animate-spin rounded-full h-10 w-10 border-b-2 border-green-600 mb-4"></div>
          <p class="text-slate-500 font-medium">Loading your orders...</p>
        </div>

        <!-- EMPTY STATE -->
        <div *ngIf="!loading && orders.length === 0 && !error" class="flex flex-col items-center justify-center py-20 bg-white rounded-3xl shadow-sm border border-slate-100">
          <div class="text-5xl mb-4">🛍️</div>
          <p class="text-slate-500 text-lg">No orders placed yet.</p>
        </div>

        <!-- ORDERS GRID -->
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
          <div *ngFor="let order of orders"
               class="bg-white p-4 md:p-5 rounded-3xl shadow-sm border border-slate-100 hover:shadow-md transition-all duration-300 relative overflow-hidden group">
            
            <!-- STATUS BADGE TOP RIGHT -->
            <div class="absolute top-4 right-4 z-10">
              <span class="px-3 py-1 text-xs rounded-full font-bold uppercase tracking-wider"
                    [ngClass]="order?.status === 'CANCELLED' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'">
                {{ statusLabels[order?.status] || order?.status }}
              </span>
            </div>

            <div class="flex flex-col sm:flex-row gap-4">
              <!-- IMAGE COMPACT -->
              <div class="w-full sm:w-32 h-32 flex-shrink-0">
                <img *ngIf="order?.cropImageUrl; else noImage"
                     [src]="getImageUrl(order)"
                     alt="{{ order?.cropName }}"
                     class="w-full h-full object-cover rounded-2xl group-hover:scale-105 transition-transform duration-500"
                     (error)="onImageError($event)" />
                <ng-template #noImage>
                  <div class="w-full h-full bg-slate-100 flex items-center justify-center rounded-2xl text-slate-400 text-xs text-center p-2">
                    No Image
                  </div>
                </ng-template>
              </div>

              <!-- CONTENT -->
              <div class="flex-1 space-y-1">
                <div class="flex flex-col">
                  <span class="text-xs font-bold text-slate-400 uppercase tracking-tighter">{{ order?.orderCode }}</span>
                  <h2 class="text-lg font-bold text-slate-800 leading-tight">{{ order?.cropName }}</h2>
                  <span class="text-xs text-green-600 font-semibold">{{ order?.cropType }}</span>
                </div>

                <div class="grid grid-cols-2 gap-2 mt-2">
                  <div class="bg-slate-50 p-2 rounded-xl">
                    <p class="text-[10px] text-slate-400 font-bold uppercase">Weight</p>
                    <p class="text-sm font-bold text-slate-700">{{ order?.quantity }} kg</p>
                  </div>
                  <div class="bg-green-50 p-2 rounded-xl">
                    <p class="text-[10px] text-green-600/60 font-bold uppercase">Total</p>
                    <p class="text-sm font-bold text-green-700">₹{{ order?.totalAmount | number:'1.0-0' }}</p>
                  </div>
                </div>
              </div>
            </div>

            <div class="mt-4 pt-4 border-t border-slate-50 space-y-2">
               <!-- FARMER & DISTRIBUTOR INFO -->
               <div class="grid grid-cols-2 gap-2 pb-2">
                 <div class="flex flex-col text-[11px] text-slate-500">
                   <span class="font-bold uppercase text-[9px] text-slate-400">Farmer</span>
                   <span class="truncate">{{ order?.farmerName || 'N/A' }}</span>
                 </div>
                 <div class="flex flex-col text-[11px] text-slate-500">
                   <span class="font-bold uppercase text-[9px] text-slate-400">Distributor</span>
                   <span class="truncate">{{ order?.distributorName || 'Assigned' }}</span>
                 </div>
               </div>

               <!-- PAYMENT & ADDRESS -->
               <div class="bg-slate-50/50 p-2.5 rounded-2xl space-y-1.5 border border-slate-100/50">
                 <div class="flex items-center justify-between text-[11px]">
                   <span class="text-slate-400 font-medium">Payment ({{ order?.paymentMethod }})</span>
                   <span class="font-bold" [ngClass]="{
                     'text-green-600': order?.paymentStatus === 'PAID' || order?.paymentStatus === 'COLLECTED',
                     'text-amber-500': order?.paymentStatus === 'PENDING',
                     'text-red-500': order?.paymentStatus === 'CANCELLED'
                   }">{{ order?.paymentStatus }}</span>
                 </div>
                 <div class="flex items-start gap-2 text-[11px] text-slate-600">
                   <span class="font-bold text-slate-400 flex-shrink-0">📍</span>
                   <span class="line-clamp-1 italic">{{ order?.deliveryAddress || 'N/A' }}</span>
                 </div>
               </div>
               
               <div class="text-[9px] text-slate-400 text-right mt-1 font-mono tracking-tighter">
                 PLACED ON: {{ order?.createdAt | date:'MMM d, y, h:mm a' }}
               </div>
            </div>

            <!-- ACTIONS -->
            <div class="mt-4 flex gap-2">
              <button
                (click)="trackingOrder = order"
                [disabled]="order?.status === 'CANCELLED'"
                class="flex-1 px-4 py-2.5 rounded-2xl font-bold text-sm transition-all"
                [ngClass]="order?.status === 'CANCELLED' ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-slate-900 text-white hover:bg-slate-800 active:scale-95'">
                Track Order
              </button>

              <button *ngIf="order?.status !== 'DELIVERED' && order?.status !== 'CANCELLED'"
                      (click)="cancelOrder(order.orderId)"
                      class="px-4 py-2.5 rounded-2xl font-bold text-sm bg-red-50 text-red-600 hover:bg-red-100 transition-all active:scale-95">
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- TRACKING MODAL -->
      <div *ngIf="trackingOrder" class="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4"
           (click)="trackingOrder = null">
        <div class="bg-white rounded-[2.5rem] w-full max-w-md p-6 shadow-2xl animate-in fade-in zoom-in duration-300"
             (click)="$event.stopPropagation()">
          <div class="flex justify-between items-center mb-6">
            <div>
              <h2 class="text-xl font-extrabold text-slate-800">Track Order</h2>
              <p class="text-sm text-slate-400 font-medium">{{ trackingOrder?.orderCode }}</p>
            </div>
            <button (click)="trackingOrder = null" class="w-10 h-10 bg-slate-50 rounded-full flex items-center justify-center text-slate-800 font-bold hover:bg-slate-100 transition">✕</button>
          </div>

          <div class="space-y-6 relative ml-4">
            <!-- Line -->
            <div class="absolute top-2 bottom-2 left-[5px] w-[2px] bg-slate-100"></div>

            <div *ngFor="let item of trackingSteps(trackingOrder); let last = last" class="flex gap-4 relative">
              <div class="w-3 h-3 rounded-full mt-1.5 z-10" 
                   [ngClass]="item.time ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]' : 'bg-slate-200'"></div>
              <div class="flex-1">
                <p class="font-bold text-slate-800 text-sm" [class.text-slate-400]="!item.time">{{ item.title }}</p>
                <div *ngIf="item.time" class="text-[11px] text-slate-500 space-y-0.5">
                  <p>{{ item.time | date:'MMM d, h:mm a' }}</p>
                  <p *ngIf="item.location" class="font-medium text-slate-400 italic font-serif">📍 {{ item.location }}</p>
                </div>
                <p *ngIf="!item.time" class="text-[11px] text-slate-400 font-medium italic">Waiting for update...</p>
              </div>
            </div>
          </div>

          <button (click)="trackingOrder = null" class="w-full mt-8 py-3.5 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition active:scale-95">
            Got it
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    @keyframes fade-in {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    
    @keyframes zoom-in {
      from { transform: scale(0.95); }
      to { transform: scale(1); }
    }
    
    .animate-in {
      animation: fade-in 0.2s ease-out, zoom-in 0.2s ease-out;
    }
  `]
})
export class MyOrdersComponent implements OnInit {
  user: any;
  orders: any[] = [];
  loading = true;
  error: string = '';
  trackingOrder: any = null;

  statusLabels: any = {
    PLACED: 'Order Placed',
    CONFIRMED: 'Order Confirmed ✅',
    PAID: 'Paid ✅',
    PENDING_PAYMENT: 'Pending Payment ⌛',
    SHIPPED: 'Shipped 🚚',
    DELIVERED: 'Delivered 📦',
    PAYMENT_COLLECTED: 'Payment Collected 💰',
    COMPLETED: 'Completed ⭐',
    CANCELLED: 'Cancelled ❌'
  };

  constructor(
    private auth: AuthService,
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit(): void {
    console.log('MyOrdersComponent initialized');
    this.user = this.auth.user;
    this.auth.refreshUser().then(u => {
      if (u) this.user = u;
      this.fetchOrders();
    });
  }

  fetchOrders() {
    this.error = '';

    if (!this.user?.id) {
      console.warn('No user ID found, cannot fetch orders');
      this.error = 'User ID not found. Please try logging in again.';
      this.loading = false;
      return;
    }

    this.loading = true;
    const cacheBreaker = new Date().getTime();
    const apiUrl = `${environment.apiUrl}/orders?consumerId=${this.user.id}&full=true&t=${cacheBreaker}`;
    console.log('Fetching orders from:', apiUrl);
    console.log('Full API base URL:', environment.apiUrl);
    console.log('Consumer ID:', this.user.id);

    this.http.get<any>(apiUrl).subscribe({
      next: res => {
        console.log('✅ Orders fetched successfully:', res);

        // Handle different response formats
        if (res?.data) {
          this.orders = Array.isArray(res.data) ? res.data : [];
          console.log('Orders from res.data:', this.orders);
        } else if (Array.isArray(res)) {
          this.orders = res;
          console.log('Orders from direct array:', this.orders);
        } else {
          this.orders = [];
          console.warn('Unexpected response format:', res);
        }

        console.log(`Total orders loaded: ${this.orders.length}`);
        this.loading = false;
        this.error = '';
        this.cdr.detectChanges();
      },
      error: err => {
        console.error('❌ Error fetching orders:', err);
        console.error('Error status:', err.status);
        console.error('Error statusText:', err.statusText);
        console.error('Error message:', err.message);
        console.error('Error body:', err.error);

        // Provide user-friendly error messages
        if (err.status === 0) {
          this.error = 'Cannot connect to server. Please check your internet connection.';
        } else if (err.status === 401) {
          this.error = 'Unauthorized. Please log in again.';
        } else if (err.status === 403) {
          this.error = 'Access forbidden. You do not have permission to view orders.';
        } else if (err.status === 404) {
          this.error = 'Orders endpoint not found. Please contact support.';
        } else if (err.status === 500) {
          this.error = 'Server error. Please try again later.';
        } else {
          this.error = err.error?.message || err.message || 'Failed to load orders. Please try again.';
        }

        this.orders = [];
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  cancelOrder(orderId: number) {
    if (!orderId) {
      alert('Invalid order ID');
      return;
    }

    const reason = prompt('Please enter a reason for cancellation');
    if (!reason || reason.trim() === '') {
      console.log('Cancellation aborted - no reason provided');
      return;
    }

    console.log(`Cancelling order ${orderId} with reason: ${reason}`);

    this.http.delete(`${environment.apiUrl}/orders/${orderId}`, {
      body: { cancelReason: reason.trim() }
    }).subscribe({
      next: () => {
        console.log(`Order ${orderId} cancelled successfully`);
        alert('Order cancelled successfully');
        this.fetchOrders();
      },
      error: err => {
        console.error('Error cancelling order:', err);
        alert(err.error?.message || 'Failed to cancel order. Please try again.');
      }
    });
  }

  // TRACKING WITH LOCATION
  trackingSteps(order: any) {
    if (!order) return [];

    const steps: any[] = [
      {
        title: 'Order Placed',
        time: order.createdAt,
        location: this.formatLocation(order.deliveryAddress)
      },
    ];

    if (order.paymentMethod === 'UPI') {
      steps.push({
        title: 'Paid',
        time: order.createdAt,
        location: null
      });
    } else {
      steps.push({
        title: 'Pending Payment',
        time: order.createdAt,
        location: null
      });
    }

    steps.push({
      title: 'Reached Warehouse',
      time: order.warehouseAt,
      location: this.formatLocation(order.warehouseLocation)
    });

    steps.push({
      title: 'Shipped',
      time: order.inTransitAt,
      location: this.formatLocation(order.transitLocation)
    });

    steps.push({
      title: 'Delivered',
      time: order.deliveredAt,
      location: this.formatLocation(order.deliveryAddress)
    });

    if (order.paymentMethod === 'COD') {
      steps.push({
        title: 'Payment Collected',
        time: (order.status === 'PAYMENT_COLLECTED' || order.status === 'COMPLETED' || order.paymentStatus === 'COLLECTED') ? (order.updatedAt || order.deliveredAt) : null,
        location: null
      });
    }

    steps.push({
      title: 'Completed',
      time: order.status === 'COMPLETED' ? (order.updatedAt || order.deliveredAt) : null,
      location: null
    });

    return steps;
  }

  formatLocation(loc: any): string {
    if (!loc) return '';
    if (typeof loc === 'string') return loc;

    // if loc is an object
    const parts = [];
    if (loc.street) parts.push(loc.street);
    if (loc.city) parts.push(loc.city);
    if (loc.state) parts.push(loc.state);
    if (loc.pincode) parts.push(loc.pincode);

    return parts.join(', ');
  }

  getImageUrl(order: any): string {
    if (!order) return '/assets/placeholder.png';

    if (order.cropImageUrl) {
      if (order.cropImageUrl.startsWith('http')) {
        return order.cropImageUrl;
      } else if (order.cropImageUrl.startsWith('/uploads')) {
        return `${API}${order.cropImageUrl}`;
      }
    }

    if (order.imageName) {
      return `${API}/uploads/${order.imageName}`;
    }

    return '/assets/placeholder.png';
  }

  onImageError(event: Event) {
    const img = event.target as HTMLImageElement;
    console.warn('Image failed to load:', img.src);
    img.src = '/assets/placeholder.png';
  }
}