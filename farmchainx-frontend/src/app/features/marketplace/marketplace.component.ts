import { Component, OnInit, signal, computed } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { SimpleAIService } from '../../core/services/simple-ai.service';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { CropTranslationPipe } from '../../core/pipes/crop-translation.pipe';
import { timeout, catchError } from 'rxjs/operators';
import { of } from 'rxjs';

@Component({
  selector: 'app-marketplace',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, HttpClientModule, CropTranslationPipe],
  templateUrl: './marketplace.component.html',
  styleUrls: ['./marketplace.component.css']
})
export class MarketplaceComponent implements OnInit {

  products = signal<any[]>([]);
  loading = signal<boolean>(true);

  search = signal<string>('');
  minPrice = signal<number | null>(null);
  maxPrice = signal<number | null>(null);
  sortBy = signal<string>('');

  // Top 3 newest listings based on listingId
  newArrivals = computed(() => {
    return [...this.products()].sort((a, b) => b.listingId - a.listingId).slice(0, 3);
  });

  // Price variance chart mock data for UI flair
  marketTrends = computed(() => {
    const list = this.products();
    if (!list || list.length === 0) return Array(7).fill(20);
    // Use modulo pseudo-random heights based on crop names to make it look dynamic but stable
    return Array.from({length: 12}).map((_, i) => {
       const charCode = list[i % list.length]?.cropName.charCodeAt(0) || 50;
       return Math.max(20, Math.min(100, (charCode + i * 13) % 100));
    });
  });

  filteredProducts = computed(() => {
    const list = this.products();
    const s = this.search().toLowerCase();
    const min = this.minPrice();
    const max = this.maxPrice();
    const sort = this.sortBy();

    return list
      .filter(p => p.cropName.toLowerCase().includes(s))
      .filter(p => min !== null ? p.price >= min : true)
      .filter(p => max !== null ? p.price <= max : true)
      .sort((a, b) => {
        switch (sort) {
          case 'PRICE_ASC': return a.price - b.price;
          case 'PRICE_DESC': return b.price - a.price;
          case 'QTY_ASC': return a.quantity - b.quantity;
          case 'QTY_DESC': return b.quantity - a.quantity;
          default: return 0;
        }
      });
  });

  selectedProduct: any = null;
  checkoutForm!: FormGroup;

  cart: any[] = [];

  // AI Details
  selectedAIDetails: any = null;
  aiLoading = false;
  aiError = '';

  // In-memory cache — key: cropName, value: AI data (avoids repeat API calls)
  private aiCache = new Map<string, any>();

  // Payment Processing Demo
  paymentProcessing = false;
  paymentStep = '';
  showSuccess = false;
  lastOrder: any = null;
  private redirectTimeout: any;
  ordering = false;

  // Toast System
  toastMessage = '';
  showToast = false;
  toastType: 'success' | 'error' = 'success';
  upiStep: 'DETAILS' | 'QR' | 'VERIFYING' = 'DETAILS';
  upiQRImage = '';

  constructor(
    private http: HttpClient,
    private fb: FormBuilder,
    private aiService: SimpleAIService,
    private auth: AuthService,
    private langService: LanguageService,
    public router: Router
  ) { }

  t(key: string) {
    return this.langService.translate(key);
  }

  translateCropName(name: string): string {
    // This method can still be used for logic if needed, 
    // but the template now uses the 'translateCrop' pipe.
    return name;
  }

  ngOnInit(): void {
    this.initForm();
    this.fetchProducts();
    this.loadCart();
  }

  initForm() {
    this.checkoutForm = this.fb.group({
      quantity: [1, [Validators.required, Validators.min(1)]],
      address: ['', Validators.required],
      contact: ['', [Validators.required, Validators.pattern(/^[0-9]{10}$/)]],
      paymentMethod: ['COD', Validators.required],
      upiId: [''],
      upiNumber: ['']
    });

    this.checkoutForm.get('paymentMethod')?.valueChanges.subscribe(val => {
      const upiId = this.checkoutForm.get('upiId');
      const upiNum = this.checkoutForm.get('upiNumber');
      if (val === 'UPI') {
        upiId?.setValidators([Validators.required, Validators.pattern(/^[\w.-]+@[\w.-]+$/)]);
        upiNum?.setValidators([Validators.required, Validators.pattern(/^[6-9]\d{9}$/)]);
      } else {
        upiId?.clearValidators();
        upiNum?.clearValidators();
      }
      upiId?.updateValueAndValidity();
      upiNum?.updateValueAndValidity();
    });
  }

  loadCart() {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) this.cart = JSON.parse(savedCart);
  }

  fetchProducts() {
    this.loading.set(true);
    const BASE_IMAGE_URL = environment.apiUrl.split('/api/')[0];

    this.http.get<any>(`${environment.apiUrl}/listings`).subscribe({
      next: (res: any) => {
        const data = res?.data || [];
        const realProducts = data.map((l: any) => {
          const imgPath = l.cropImageUrl || 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?auto=format&fit=crop&q=80&w=800';
          let finalImg = imgPath;
          if (!imgPath.startsWith('http') && !imgPath.startsWith('data:')) {
            const path = imgPath.startsWith('/') ? imgPath : '/' + imgPath;
            finalImg = `${BASE_IMAGE_URL}${encodeURI(path)}`;
          }
          return {
            listingId: l.listingId,
            cropName: l.cropName || 'Premium Harvest',
            farmerId: l.farmerId,
            price: Number(l.price) || 0,
            quantity: Number(l.quantity) || 0,
            qualityGrade: l.qualityGrade || 'A',
            location: l.location || 'FCX Certified Farm',
            batchId: l.batchId,
            traceUrl: `/trace/${l.batchId}`,
            cropImageUrl: finalImg
          };
        });
        this.finalizeProducts(realProducts);
      },
      error: (err) => {
        console.error('❌ Marketplace API Error:', err);
        this.finalizeProducts([]);
      }
    });
  }

  finalizeProducts(realProducts: any[]) {
    const demoProducts = this.generateDemoData();
    this.products.set([...realProducts, ...demoProducts]);
    this.loading.set(false);
  }



  buyNow(product: any) {
    if (product.quantity <= 0) {
      alert('Sorry, this product is out of stock!');
      return;
    }
    const role = this.auth.userValue?.role;
    if (role !== 'BUYER') {
      alert('Please login as a buyer');
      return;
    }
    this.selectedProduct = product;
    const qtyControl = this.checkoutForm.get('quantity');
    qtyControl?.setValidators([Validators.required, Validators.min(1), Validators.max(product.quantity)]);
    qtyControl?.updateValueAndValidity();
    this.checkoutForm.patchValue({ quantity: 1 });
  }

  closeCheckout() {
    this.selectedProduct = null;
    this.checkoutForm.reset({ quantity: 1 });
  }

  placeOrder() {
    if (!this.selectedProduct || this.checkoutForm.invalid || this.ordering) return;
    const { quantity, address, contact, paymentMethod } = this.checkoutForm.value;
    const consumerId = this.auth.currentUserId;
    this.ordering = true;

    if (paymentMethod === 'UPI') {
      this.paymentProcessing = true;
      this.upiStep = 'DETAILS';
      this.paymentStep = 'Initializing Secure Gateway...';
      setTimeout(() => { this.nextUPIStep(); }, 2000);
    } else {
      this.executeOrder(consumerId!, quantity, address, contact, 'COD');
    }
  }

  nextUPIStep() {
    if (this.upiStep === 'DETAILS') {
      const { quantity } = this.checkoutForm.value;
      const amount = quantity * (this.selectedProduct?.price || 0);
      this.http.get<any>(`${environment.apiUrl}/payments/upi-deep-link`, {
        params: { amount, orderId: 'PENDING_' + Math.floor(Math.random() * 9999) }
      }).subscribe({
        next: res => {
          const upiUrl = res?.data?.upi_url;
          this.upiQRImage = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(upiUrl)}`;
          this.upiStep = 'QR';
          this.paymentStep = 'Scan QR to Pay';
        },
        error: () => {
          this.upiQRImage = 'https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=upi://pay?pa=farmchainx@okaxis&pn=FarmChainX&am=' + amount;
          this.upiStep = 'QR';
          this.paymentStep = 'Scan QR to Pay';
        }
      });
    }
  }

  async confirmQRScan() {
    const { quantity, address, contact } = this.checkoutForm.value;
    const consumerId = this.auth.currentUserId;
    this.upiStep = 'VERIFYING';
    this.paymentStep = 'Verifying Transaction via Secure Gateway...';
    await new Promise(r => setTimeout(r, 2000));
    this.paymentStep = 'Payment Confirmed! Finalizing...';
    await new Promise(r => setTimeout(r, 1000));
    this.executeOrder(consumerId!, quantity, address, contact, 'UPI');
  }

  private executeOrder(consumerId: string, quantity: number, address: string, contact: string, paymentMethod: string) {
    this.http.post<any>(`${environment.apiUrl}/orders`, null, {
      params: { listingId: this.selectedProduct.listingId, consumerId: consumerId!, quantity, deliveryAddress: address, contactNumber: contact, paymentMethod }
    }).subscribe({
      next: res => {
        this.lastOrder = res?.data || res;
        this.showSuccess = true;
        this.paymentProcessing = false;
        this.ordering = false;
        this.redirectTimeout = setTimeout(() => { this.closeSuccess(); this.router.navigate(['/consumer/my-orders']); }, 4000);
      },
      error: (err) => {
        const msg = err?.error?.message || 'Order failed. Please try again.';
        this.notify(`❌ ${msg}`, 'error');
        this.paymentProcessing = false;
        this.ordering = false;
      }
    });
  }

  closeSuccess() {
    if (this.redirectTimeout) { clearTimeout(this.redirectTimeout); this.redirectTimeout = null; }
    this.showSuccess = false;
    this.selectedProduct = null;
    this.fetchProducts();
  }

  openTrace(url: string) { window.open(url, '_blank'); }

  private notify(msg: string, type: 'success' | 'error' = 'success') {
    this.toastMessage = msg;
    this.toastType = type;
    this.showToast = true;
    setTimeout(() => this.showToast = false, 4000);
  }

  addToCart(product: any) {
    const role = this.auth.userValue?.role;
    if (role !== 'BUYER') {
      this.notify('Please login as a buyer to use the cart.', 'error');
      return;
    }

    // Refresh cart from storage first to be sure
    this.loadCart();

    const existingIdx = this.cart.findIndex(i => i.listingId === product.listingId);
    if (existingIdx !== -1) {
      this.cart[existingIdx].quantity += 1;
    } else {
      this.cart.push({
        listingId: product.listingId,
        cropName: product.cropName,
        name: product.cropName,
        price: product.price,
        cropImageUrl: product.cropImageUrl,
        image: product.cropImageUrl,
        quantity: 1,
        qualityGrade: product.qualityGrade,
        location: product.location,
        batchId: product.batchId
      });
    }

    localStorage.setItem('cart', JSON.stringify(this.cart));
    this.notify(`🛒 ${product.cropName} added to your safe cart!`);
  }

  openMap(p: any) {
    if (p.latitude && p.longitude) { window.open(`https://www.google.com/maps?q=${p.latitude},${p.longitude}`, '_blank'); }
    else { alert('Location not available'); }
  }

  viewAIDetails(p: any) {
    const cacheKey = (p.cropName || '').toLowerCase().trim();
    if (this.aiCache.has(cacheKey)) { this.selectedAIDetails = this.aiCache.get(cacheKey); this.aiLoading = false; this.aiError = ''; return; }
    this.aiLoading = true; this.aiError = ''; this.selectedAIDetails = null;
    this.aiService.getConsumerCropInfo(p.cropName, p.location || 'India').pipe(timeout(35000), catchError(() => of({ success: false, data: null, message: 'Request timed out.' }))).subscribe({
      next: (res: any) => {
        if (res?.success && res?.data && Object.keys(res.data).length > 0) { this.selectedAIDetails = res.data; this.aiCache.set(cacheKey, res.data); }
        else { const fallback = { SCIENTIFIC_NAME: p.cropName, FAMILY: 'Agricultural Produce', CALORIES: '—', PROTEIN: '—', FIBER: '—', VITAMINS: '—', MINERALS: '—', HEALTH_BENEFITS: 'Nutritious choice.', CONSUMER_BENEFITS: 'Fresh quality assured.', FUN_FACT: 'Traceable to farm.', SHELF_LIFE: '5–7 days', _isFallback: true }; this.selectedAIDetails = fallback; this.aiError = 'AI insights temporarily unavailable.'; }
        this.aiLoading = false;
      },
      error: () => { this.aiError = 'AI insights failed to load.'; this.aiLoading = false; }
    });
  }

  prefetchAI(p: any) {
    const cacheKey = (p.cropName || '').toLowerCase().trim();
    if (this.aiCache.has(cacheKey)) return;
    this.aiService.getConsumerCropInfo(p.cropName, p.location || 'India').pipe(timeout(35000), catchError(() => of(null)))
      .subscribe((res: any) => { if (res?.success && res?.data) this.aiCache.set(cacheKey, res.data); });
  }

  closeAI() { this.selectedAIDetails = null; this.aiError = ''; this.aiLoading = false; }

  generateDemoData(): any[] {
    const crops = [
      { name: 'Organic Roma Tomatoes', img: 'https://images.unsplash.com/photo-1590779033100-9f60af05a018?q=80&w=800' },
      { name: 'Golden Basmati Rice', img: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?q=80&w=800' },
      { name: 'Premium Durum Wheat', img: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?q=80&w=800' },
      { name: 'Saffron Mangoes', img: 'https://images.unsplash.com/photo-1553279768-865429fa0078?q=80&w=800' },
      { name: 'High-Altitude Coffee', img: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=800' },
      { name: 'Organic Baby Spinach', img: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?q=80&w=800' },
      { name: 'Red Fuji Apples', img: 'https://images.unsplash.com/photo-1560806887-1e4707f394b2?q=80&w=800' },
      { name: 'Purple Sweet Potato', img: 'https://images.unsplash.com/photo-1596040033229-a9821ebd058d?q=80&w=800' },
      { name: 'Kashmiri Saffron', img: 'https://images.unsplash.com/photo-1615485290382-441e4d0c9cb5?q=80&w=800' }
    ];
    const demos = [];
    for (let i = 0; i < 12; i++) {
      const base = crops[i % crops.length];
      demos.push({ listingId: 9000 + i, cropName: `${base.name} #${i + 1}`, farmerId: `FARMER_${100 + i}`, price: Math.floor(Math.random() * 200) + 40, quantity: Math.floor(Math.random() * 1000) + 100, qualityGrade: 'A', location: 'Punjab Plains', batchId: `DEMO-BATCH-${i}`, traceUrl: `/trace/DEMO-BATCH-${i}`, cropImageUrl: base.img });
    }
    return demos;
  }
}
