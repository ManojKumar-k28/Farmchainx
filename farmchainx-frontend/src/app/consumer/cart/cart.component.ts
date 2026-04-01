import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../../core/services/auth.service';
import { environment } from '../../../environments/environment';

@Component({
    selector: 'app-cart',
    standalone: true,
    imports: [CommonModule, RouterModule, FormsModule],
    template: `
    <div class="cart-container">
      <!-- HEADER -->
      <div class="cart-header">
        <div>
          <h1 class="cart-title">🛒 My Cart</h1>
          <p class="cart-subtitle">Review your selected items before checkout</p>
        </div>
        <div class="header-actions">
          <button (click)="goToMarketplace()" class="btn-secondary">
            🍎 Continue Shopping
          </button>
          <button *ngIf="cart.length > 0" (click)="clearCart()" class="btn-danger">
            🗑️ Clear All
          </button>
        </div>
      </div>

      <!-- EMPTY STATE -->
      <div *ngIf="cart.length === 0" class="empty-state">
        <div class="empty-icon">🧺</div>
        <h3 class="empty-title">Your cart is empty</h3>
        <p class="empty-text">Browse the marketplace to add fresh produce to your cart</p>
        <button (click)="goToMarketplace()" class="btn-primary-lg">
          Explore Marketplace ➜
        </button>
      </div>

      <!-- CART ITEMS -->
      <div *ngIf="cart.length > 0" class="cart-content">
        <div class="cart-items">
          <div *ngFor="let item of cart; let i = index" class="cart-item">
            <div class="item-image-wrapper">
              <img *ngIf="item.image || item.cropImageUrl"
                   [src]="getImageUrl(item)"
                   [alt]="item.name || item.cropName"
                   class="item-image"
                   (error)="onImageError($event)" />
              <div *ngIf="!item.image && !item.cropImageUrl" class="item-image-fallback">🍎</div>
            </div>

            <div class="item-details">
              <h4 class="item-name">{{ item.name || item.cropName || 'Unknown Product' }}</h4>
              <p class="item-price">₹{{ item.price.toFixed(0) }}/kg</p>
              <div class="item-meta" *ngIf="item.qualityGrade || item.location">
                <span *ngIf="item.qualityGrade" class="meta-badge">Grade {{ item.qualityGrade }}</span>
                <span *ngIf="item.location" class="meta-location">📍 {{ item.location }}</span>
              </div>
            </div>

            <div class="item-quantity">
              <button (click)="decreaseQty(i)" class="qty-btn" [disabled]="item.quantity <= 1">−</button>
              <span class="qty-value">{{ item.quantity }} kg</span>
              <button (click)="increaseQty(i)" class="qty-btn">+</button>
            </div>

            <div class="item-subtotal">
              <span class="subtotal-label">Subtotal</span>
              <span class="subtotal-value">₹{{ (item.quantity * item.price).toFixed(0) }}</span>
            </div>

            <button (click)="removeItem(i)" class="remove-btn" title="Remove item">
               <span class="remove-icon">🗑️</span>
               <span class="remove-text">Remove</span>
            </button>
          </div>
        </div>

        <!-- CHECKOUT SECTION -->
        <div class="checkout-section">
          <div class="checkout-card">
            <h3 class="checkout-title">Order Summary</h3>

            <div class="summary-rows">
              <div class="summary-row" *ngFor="let item of cart">
                <span class="summary-item-name">{{ item.name || item.cropName }} × {{ item.quantity }}kg</span>
                <span class="summary-item-price">₹{{ (item.quantity * item.price).toFixed(0) }}</span>
              </div>
            </div>

            <div class="summary-divider"></div>

            <div class="summary-total">
              <span>Grand Total</span>
              <span class="total-value">₹{{ getCartTotal().toFixed(0) }}</span>
            </div>

            <div class="checkout-form" *ngIf="showCheckout">
              <!-- Payment Processing Overlay -->
              <div *ngIf="paymentProcessing" class="payment-overlay">
                <div class="overlay-content">
                  <div *ngIf="upiStep === 'QR'" class="qr-container">
                    <img [src]="upiQRImage" alt="Payment QR" class="qr-image" />
                    <p class="qr-text">Scan & Pay ₹{{ getCartTotal().toFixed(0) }}</p>
                    <button (click)="confirmQRScan()" class="btn-checkout">Confirm Payment Completed</button>
                    <button (click)="paymentProcessing = false" class="btn-secondary-sm">Back</button>
                  </div>
                  <div *ngIf="upiStep === 'VERIFYING'" class="verifying-container">
                    <div class="spinner"></div>
                    <p class="verifying-text">Verifying Payment Security...</p>
                  </div>
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Delivery Address</label>
                <textarea [(ngModel)]="deliveryAddress" placeholder="Enter your full delivery address..."
                  class="form-textarea"></textarea>
              </div>
              <div class="form-group">
                <label class="form-label">Contact Number</label>
                <input type="text" [(ngModel)]="contactNumber" placeholder="10-digit mobile number"
                  class="form-input" maxlength="10" />
              </div>

              <div class="form-group">
                <label class="form-label">Payment Method</label>
                <div class="payment-methods">
                  <label class="payment-option" [class.selected]="paymentMethod === 'COD'">
                    <input type="radio" [(ngModel)]="paymentMethod" value="COD" />
                    <span>💵 Cash on Delivery</span>
                  </label>
                  <label class="payment-option" [class.selected]="paymentMethod === 'UPI'">
                    <input type="radio" [(ngModel)]="paymentMethod" value="UPI" />
                    <span>💳 UPI Scan & Pay</span>
                  </label>
                </div>
              </div>

              <div class="upi-inputs" *ngIf="paymentMethod === 'UPI'">
                 <div class="form-group">
                    <label class="form-label">UPI ID (e.g. user@bank)</label>
                    <input type="text" [(ngModel)]="upiId" placeholder="user@bank" class="form-input" />
                 </div>
              </div>
            </div>

            <button *ngIf="!showCheckout" (click)="showCheckout = true" class="btn-checkout">
              Proceed to Checkout ➜
            </button>

            <div *ngIf="showCheckout" class="checkout-actions">
              <button (click)="placeAllOrders()" [disabled]="ordering || !isCheckoutValid()"
                class="btn-checkout">
                {{ ordering ? '⏳ Processing...' : (paymentMethod === 'UPI' ? '📲 Scan & Pay Now' : '✅ Confirm Purchase') }}
              </button>
              <button (click)="showCheckout = false" class="btn-secondary-sm">Cancel</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
    styles: [`
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');

    :host {
      display: block;
      font-family: 'Inter', 'Poppins', sans-serif;
    }

    .cart-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 2rem;
    }

    /* Header */
    .cart-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 2rem;
      flex-wrap: wrap;
      gap: 1rem;
    }

    .cart-title {
      font-size: 2rem;
      font-weight: 900;
      color: #0f172a;
      letter-spacing: -0.03em;
    }

    .cart-subtitle {
      color: #64748b;
      font-size: 0.9rem;
      font-weight: 500;
      margin-top: 0.25rem;
    }

    .header-actions {
      display: flex;
      gap: 0.75rem;
    }

    /* Buttons */
    .btn-secondary {
      padding: 0.6rem 1.2rem;
      background: #f1f5f9;
      color: #334155;
      border: none;
      border-radius: 0.75rem;
      font-weight: 700;
      font-size: 0.8rem;
      cursor: pointer;
      transition: all 0.3s;
    }

    .btn-secondary:hover { background: #e2e8f0; }

    .btn-secondary-sm {
      padding: 0.6rem 1.2rem;
      background: #f1f5f9;
      color: #475569;
      border: none;
      border-radius: 0.75rem;
      font-weight: 700;
      font-size: 0.8rem;
      cursor: pointer;
      transition: all 0.3s;
    }

    .btn-danger {
      padding: 0.6rem 1.2rem;
      background: #fef2f2;
      color: #dc2626;
      border: 1px solid #fecaca;
      border-radius: 0.75rem;
      font-weight: 700;
      font-size: 0.8rem;
      cursor: pointer;
      transition: all 0.3s;
    }

    .btn-danger:hover { background: #fee2e2; }

    .btn-primary-lg {
      padding: 1rem 2.5rem;
      background: linear-gradient(135deg, #10b981, #059669);
      color: white;
      border: none;
      border-radius: 1rem;
      font-weight: 800;
      font-size: 0.85rem;
      cursor: pointer;
      box-shadow: 0 8px 24px -6px rgba(16, 185, 129, 0.4);
      transition: all 0.3s;
    }

    .btn-primary-lg:hover { transform: translateY(-2px); }

    .btn-checkout {
      width: 100%;
      padding: 1rem;
      background: linear-gradient(135deg, #10b981, #059669);
      color: white;
      border: none;
      border-radius: 1rem;
      font-weight: 800;
      font-size: 0.85rem;
      cursor: pointer;
      box-shadow: 0 8px 24px -6px rgba(16, 185, 129, 0.4);
      transition: all 0.3s;
    }

    .btn-checkout:hover:not(:disabled) { transform: translateY(-2px); }
    .btn-checkout:disabled { opacity: 0.5; cursor: not-allowed; }

    /* Empty State */
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 5rem 2rem;
      text-align: center;
    }

    .empty-icon {
      font-size: 4rem;
      margin-bottom: 1.5rem;
      opacity: 0.6;
    }

    .empty-title {
      font-size: 1.5rem;
      font-weight: 800;
      color: #0f172a;
      margin-bottom: 0.5rem;
    }

    .empty-text {
      color: #64748b;
      font-weight: 500;
      margin-bottom: 2rem;
    }

    /* Cart Content */
    .cart-content {
      display: grid;
      grid-template-columns: 1fr 380px;
      gap: 2rem;
      align-items: start;
    }

    @media (max-width: 900px) {
      .cart-content {
        grid-template-columns: 1fr;
      }
    }

    /* Cart Items */
    .cart-items {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }

    .cart-item {
      display: flex;
      align-items: center;
      gap: 1.25rem;
      padding: 1.25rem;
      background: white;
      border-radius: 1.5rem;
      box-shadow: 0 4px 16px -4px rgba(0, 0, 0, 0.05);
      border: 1px solid rgba(0, 0, 0, 0.03);
      transition: all 0.3s;
    }

    .cart-item:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 24px -6px rgba(0, 0, 0, 0.1);
    }

    .item-image-wrapper {
      width: 80px;
      height: 80px;
      border-radius: 1rem;
      overflow: hidden;
      flex-shrink: 0;
    }

    .item-image {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .item-image-fallback {
      width: 100%;
      height: 100%;
      background: #f1f5f9;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 2rem;
    }

    .item-details {
      flex: 1;
      min-width: 0;
    }

    .item-name {
      font-size: 1rem;
      font-weight: 800;
      color: #0f172a;
      margin-bottom: 0.25rem;
    }

    .item-price {
      font-size: 0.85rem;
      font-weight: 700;
      color: #10b981;
    }

    .item-meta {
      display: flex;
      gap: 0.5rem;
      margin-top: 0.3rem;
      flex-wrap: wrap;
    }

    .meta-badge {
      font-size: 0.6rem;
      font-weight: 800;
      color: #6366f1;
      background: #eef2ff;
      padding: 0.2rem 0.5rem;
      border-radius: 0.4rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .meta-location {
      font-size: 0.65rem;
      font-weight: 600;
      color: #94a3b8;
    }

    /* Quantity */
    .item-quantity {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .qty-btn {
      width: 32px;
      height: 32px;
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      border-radius: 0.5rem;
      font-weight: 800;
      font-size: 1rem;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s;
    }

    .qty-btn:hover:not(:disabled) { background: #e2e8f0; }
    .qty-btn:disabled { opacity: 0.3; cursor: not-allowed; }

    .qty-value {
      font-size: 0.85rem;
      font-weight: 700;
      color: #1e293b;
      min-width: 50px;
      text-align: center;
    }

    /* Subtotal */
    .item-subtotal {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      min-width: 80px;
    }

    .subtotal-label {
      font-size: 0.6rem;
      font-weight: 700;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.1em;
    }

    .subtotal-value {
      font-size: 1.1rem;
      font-weight: 800;
      color: #0f172a;
    }

    .remove-btn {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.5rem 1rem;
      background: white;
      border: 1.5px solid #fee2e2;
      border-radius: 0.75rem;
      color: #dc2626;
      font-size: 0.75rem;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      cursor: pointer;
      transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .remove-btn:hover {
      background: #fef2f2;
      border-color: #fecaca;
    }

    /* Checkout Card */
    .checkout-section {
      position: sticky;
      top: 2rem;
    }

    .checkout-card {
      background: white;
      border-radius: 1.75rem;
      padding: 2rem;
      box-shadow: 0 8px 30px -10px rgba(0, 0, 0, 0.08);
      border: 1px solid rgba(0, 0, 0, 0.03);
    }

    .checkout-title {
      font-size: 1.2rem;
      font-weight: 800;
      color: #0f172a;
      margin-bottom: 1.5rem;
    }

    .summary-rows {
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
    }

    .summary-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .summary-item-name {
      font-size: 0.8rem;
      font-weight: 600;
      color: #64748b;
    }

    .summary-item-price {
      font-size: 0.85rem;
      font-weight: 700;
      color: #1e293b;
    }

    .summary-divider {
      height: 1px;
      background: #e2e8f0;
      margin: 1rem 0;
    }

    .summary-total {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 1.5rem;
      font-weight: 800;
      color: #0f172a;
    }

    .total-value {
      font-size: 1.5rem;
      color: #10b981;
    }

    /* Checkout Form */
    .checkout-form {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      margin-bottom: 1.25rem;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 0.4rem;
    }

    .form-label {
      font-size: 0.7rem;
      font-weight: 800;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.1em;
    }

    .form-textarea {
      padding: 0.75rem 1rem;
      border: 2px solid #e2e8f0;
      border-radius: 0.75rem;
      font-size: 0.85rem;
      font-weight: 600;
      color: #1e293b;
      resize: none;
      height: 80px;
      outline: none;
      transition: border-color 0.3s;
      font-family: inherit;
    }

    .form-textarea:focus { border-color: #10b981; }

    .form-input {
      padding: 0.75rem 1rem;
      border: 2px solid #e2e8f0;
      border-radius: 0.75rem;
      font-size: 0.85rem;
      font-weight: 600;
      color: #1e293b;
      outline: none;
      transition: border-color 0.3s;
      font-family: inherit;
    }

    .form-input:focus { border-color: #10b981; }

    .checkout-actions {
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    @media (max-width: 600px) {
      .cart-item {
        flex-wrap: wrap;
      }

      .item-quantity {
        width: 100%;
        justify-content: center;
      }

      .item-subtotal {
        align-items: center;
      }
    }

    /* Payment Specific Styles */
    .payment-methods {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      margin-top: 0.5rem;
    }

    .payment-option {
      display: flex;
      align-items: center;
      gap: 1rem;
      padding: 1rem;
      border: 2px solid #e2e8f0;
      border-radius: 1rem;
      cursor: pointer;
      transition: all 0.3s;
      font-weight: 700;
      font-size: 0.9rem;
      color: #334155;
    }

    .payment-option:hover { background: #f8fafc; }
    .payment-option.selected {
      border-color: #10b981;
      background: #f0fdf9;
      color: #065f46;
    }

    .payment-option input { width: 1.25rem; height: 1.25rem; accent-color: #10b981; }

    .payment-overlay {
      position: absolute;
      inset: 0;
      background: rgba(255, 255, 255, 0.95);
      backdrop-blur: 8px;
      z-index: 100;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 1.75rem;
      padding: 2rem;
      text-align: center;
    }

    .qr-container { display: flex; flex-direction: column; align-items: center; gap: 1rem; }
    .qr-image { width: 200px; height: 200px; border-radius: 1rem; border: 4px solid #f1f5f9; }
    .qr-text { font-weight: 800; color: #0f172a; font-size: 1.1rem; }

    .verifying-container { display: flex; flex-direction: column; align-items: center; gap: 1.5rem; }
    .verifying-text { font-weight: 800; color: #10b981; animate: pulse 2s infinite; }

    .spinner {
      width: 40px;
      height: 40px;
      border: 4px solid #f1f5f9;
      border-top-color: #10b981;
      border-radius: 50%;
      animation: spin 1s linear infinite;
    }

    @keyframes spin { to { transform: rotate(360deg); } }
    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.6; } }
  `]
})
export class CartComponent implements OnInit {
    cart: any[] = [];
    showCheckout = false;
    ordering = false;
    deliveryAddress = '';
    contactNumber = '';

    // Payment State
    paymentMethod = 'COD';
    upiId = '';
    paymentProcessing = false;
    upiStep: 'QR' | 'VERIFYING' = 'QR';
    upiQRImage = '';

    private readonly CART_KEY = 'cart';

    constructor(
        private router: Router,
        private http: HttpClient,
        private auth: AuthService
    ) { }

    ngOnInit(): void {
        this.loadCart();
    }

    loadCart() {
        const saved = localStorage.getItem(this.CART_KEY);
        const rawCart = saved ? JSON.parse(saved) : [];
        
        // Anti-Duplicate Strategy: Group by listingId and sum quantities
        const unique = new Map<number, any>();
        rawCart.forEach((item: any) => {
            if (unique.has(item.listingId)) {
                unique.get(item.listingId).quantity += item.quantity || 1;
            } else {
                unique.set(item.listingId, { ...item });
            }
        });
        this.cart = Array.from(unique.values());
        this.saveCart();
    }

    saveCart() {
        localStorage.setItem(this.CART_KEY, JSON.stringify(this.cart));
    }

    getImageUrl(item: any): string {
        const img = item.image || item.cropImageUrl;
        if (!img) return '';
        if (img.startsWith('http') || img.startsWith('data:')) return img;
        const BASE = environment.apiUrl.split('/api/')[0];
        return `${BASE}${img.startsWith('/') ? img : '/' + img}`;
    }

    onImageError(event: Event) {
        (event.target as HTMLImageElement).style.display = 'none';
    }

    increaseQty(index: number) {
        this.cart[index].quantity += 1;
        this.saveCart();
    }

    decreaseQty(index: number) {
        if (this.cart[index].quantity > 1) {
            this.cart[index].quantity -= 1;
            this.saveCart();
        }
    }

    removeItem(index: number) {
        this.cart.splice(index, 1);
        this.saveCart();
    }

    clearCart() {
        if (confirm('Remove all items from cart?')) {
            this.cart = [];
            localStorage.removeItem(this.CART_KEY);
        }
    }

    getCartTotal(): number {
        return this.cart.reduce((sum, item) => sum + (item.quantity * item.price), 0);
    }

    isCheckoutValid(): boolean {
        const base = this.deliveryAddress.trim().length > 5 && /^[0-9]{10}$/.test(this.contactNumber);
        if (this.paymentMethod === 'UPI') {
            return base && this.upiId.includes('@');
        }
        return base;
    }

    async confirmQRScan() {
        this.upiStep = 'VERIFYING';
        // Simulate backend verification delay
        await new Promise(r => setTimeout(r, 2500));
        this.paymentProcessing = false;
        this.executeOrders();
    }

    async placeAllOrders() {
        if (!this.isCheckoutValid()) return;

        if (this.paymentMethod === 'UPI' && !this.paymentProcessing) {
             // Generate UPI QR (Dynamic based on total)
             const amount = this.getCartTotal();
             const upiUrl = `upi://pay?pa=farmchainx@okaxis&pn=FarmChainX&am=${amount.toFixed(0)}&cu=INR`;
             this.upiQRImage = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiUrl)}`;
             this.paymentProcessing = true;
             this.upiStep = 'QR';
             return;
        }

        this.executeOrders();
    }

    async executeOrders() {
        const consumerId = this.auth.currentUserId;
        if (!consumerId) {
            alert('⚠️ Session Error: Please re-login.');
            return;
        }

        this.ordering = true;
        let successCount = 0;
        let failCount = 0;

        for (const item of this.cart) {
            try {
                await this.http.post<any>(
                    `${environment.apiUrl}/orders`,
                    null,
                    {
                        params: {
                            listingId: item.listingId,
                            consumerId: consumerId,
                            quantity: item.quantity,
                            deliveryAddress: this.deliveryAddress,
                            contactNumber: this.contactNumber,
                            paymentMethod: this.paymentMethod
                        }
                    }
                ).toPromise();
                successCount++;
            } catch (err) {
                console.error(`Failed to place order for ${item.name || item.cropName}:`, err);
                failCount++;
            }
        }

        this.ordering = false;

        if (successCount > 0) {
            this.cart = [];
            this.saveCart();

            let msg = `✅ ${successCount} order(s) placed successfully!`;
            if (failCount > 0) msg += `\n⚠️ ${failCount} order(s) failed.`;
            alert(msg);

            this.router.navigate(['/consumer/my-orders']);
        } else {
            alert('❌ Order placement failed. Please verify your connection.');
        }
    }

    goToMarketplace() {
        this.router.navigate(['/marketplace']);
    }
}
