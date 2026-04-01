import { Component, OnInit, OnDestroy, ChangeDetectorRef, NgZone, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../core/services/auth.service';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Subject, takeUntil } from 'rxjs';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen pt-28 pb-20 px-4 flex justify-center bg-[#f8fafc] animate-slide-up">
      <div class="max-w-6xl w-full grid lg:grid-cols-[380px_1fr] gap-10">
        
        <!-- LEFT: PERMANENT SIDEBAR -->
        <div class="space-y-6">
          <div class="bg-white rounded-[2.5rem] p-10 text-center border border-slate-200 shadow-xl relative overflow-hidden">
            <div class="absolute inset-0 bg-gradient-to-br from-emerald-50/50 to-transparent"></div>
            
            <!-- Profile Avatar -->
            <div class="relative inline-block mb-6 group" 
                 [class.cursor-pointer]="editMode"
                 (click)="onAvatarClick()">
              
              <!-- Default Avatar with Initials -->
              <div *ngIf="!user?.profileImageUrl && !imagePreview" 
                   class="w-28 h-28 rounded-[2.5rem] bg-slate-900 flex items-center justify-center text-4xl font-black text-white shadow-2xl shadow-slate-900/10 ring-4 ring-white overflow-hidden">
                {{ getInitials() }}
              </div>
              
              <!-- Profile Image -->
              <img *ngIf="user?.profileImageUrl && !imagePreview" 
                   [src]="getFullImageUrl(user.profileImageUrl)" 
                   class="w-28 h-28 rounded-[2.5rem] object-cover shadow-2xl ring-4 ring-white"
                   (error)="onImageError($event)"
                   alt="Profile Image">
              
              <!-- Image Preview (when new image selected) -->
              <img *ngIf="imagePreview" 
                   [src]="imagePreview" 
                   class="w-28 h-28 rounded-[2.5rem] object-cover shadow-2xl ring-4 ring-white"
                   alt="Preview">
              
              <!-- Edit Overlay -->
              <div *ngIf="editMode" 
                   class="absolute inset-0 bg-black/40 rounded-[2.5rem] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <span class="text-white text-xs font-black uppercase tracking-wider">Change</span>
              </div>
              
              <!-- Badge -->
              <div class="absolute -bottom-2 -right-2 w-10 h-10 bg-white rounded-2xl shadow-lg border border-slate-50 flex items-center justify-center text-lg">
                🛡️
              </div>
              
              <!-- Hidden File Input -->
              <input #fileInput 
                     type="file" 
                     (change)="onImageSelected($event)" 
                     accept="image/png,image/jpeg,image/jpg,image/webp" 
                     class="hidden">
            </div>

            <!-- User Name -->
            <h2 class="text-2xl font-black text-slate-900 mb-1 tracking-tight relative">
              {{ user?.name || 'Anonymous User' }}
            </h2>
            
            <!-- User Role Badge -->
            <div class="inline-flex px-4 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-black uppercase tracking-widest border border-emerald-100 mb-2 relative">
              {{ user?.role || 'USER' }} Node
            </div>

            <!-- Joined Date in sidebar -->
            <div class="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-6">
              Member Since {{ (user?.createdAt | date:'MMM yyyy') || 'Present' }}
            </div>

            <!-- Action Buttons -->
            <div class="pt-6 border-t border-slate-100 relative">
              <!-- Edit Button - Shows when NOT in edit mode -->
              <button 
                *ngIf="!editMode"
                type="button" 
                (click)="startEdit()" 
                class="w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest bg-emerald-600 text-white hover:bg-emerald-700 hover:shadow-xl transition-all duration-300 active:scale-95 shadow-lg shadow-emerald-500/20">
                Configure Identity
              </button>
              
              <!-- Cancel Button - Shows when IN edit mode -->
              <button 
                *ngIf="editMode"
                type="button" 
                (click)="cancelEdit()" 
                class="w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest bg-slate-100 text-slate-500 hover:bg-slate-200 transition-all duration-300 active:scale-95">
                Cancel Update
              </button>
            </div>
          </div>

          <!-- System Identifiers Card -->
          <div class="bg-white p-8 space-y-5 rounded-[2.5rem] border border-slate-200 shadow-lg">
            <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
              <span class="w-2 h-2 rounded-full bg-emerald-400"></span> System Identifiers
            </h3>
            
            <div class="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Global UID</p>
              <p class="text-sm font-bold text-slate-900 break-all">{{ user?.id || 'Loading...' }}</p>
            </div>
            
            <div class="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Network Email</p>
              <p class="text-sm font-bold text-slate-900 break-all">{{ user?.email || 'Loading...' }}</p>
            </div>
            
            <div class="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Account Status</p>
              <div class="flex items-center gap-2 mt-1">
                <span class="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                <p class="text-sm font-bold text-green-600">Active</p>
              </div>
            </div>

            <div class="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <p class="text-[9px] font-black text-slate-400 uppercase tracking-widest">Protocol Entry Date</p>
              <p class="text-xs font-bold text-slate-900 mt-0.5">{{ (user?.createdAt | date:'longDate') || 'Protocol Initialized Today' }}</p>
            </div>
          </div>
        </div>

        <!-- RIGHT: MAIN CONTENT AREA -->
        <div class="bg-white rounded-[3rem] p-12 border border-slate-200 shadow-2xl relative overflow-hidden">
          
          <div class="relative z-10 h-full flex flex-col">
            
            <!-- Header -->
            <div class="flex items-center justify-between mb-12">
              <div>
                <h1 class="text-4xl font-black text-slate-900 tracking-tighter italic">
                  {{ editMode ? 'Modify Digital Signature' : 'Authority Profile' }}
                </h1>
                <p class="text-slate-500 font-bold italic text-sm mt-1">
                  Global supply chain participant data
                </p>
              </div>
              <div class="h-14 w-14 bg-slate-900 text-white rounded-2xl flex items-center justify-center font-black rotate-3 shadow-xl overflow-hidden relative">
                <div class="absolute inset-0 bg-gradient-to-br from-emerald-500/20 to-transparent"></div>
                FCX
              </div>
            </div>

            <!-- ============== VIEW MODE ============== -->
            <div *ngIf="!editMode" class="grid grid-cols-1 md:grid-cols-2 gap-8 flex-1 animate-slide-up">
              
              <div class="info-group">
                <label>Assigned Name</label>
                <p>{{ user?.name || 'Unset' }}</p>
              </div>
              
              <div class="info-group">
                <label>Role Privilege</label>
                <p class="text-emerald-700 uppercase">{{ user?.role || 'USER' }}</p>
              </div>
              
              <div class="info-group">
                <label>Verified Phone</label>
                <p>{{ user?.phone || 'Not Connected' }}</p>
              </div>
              
              <div class="info-group">
                <label>Operational State</label>
                <p>{{ user?.state || 'Awaiting Selection' }}</p>
              </div>
              
              <div class="info-group">
                <label>District Hub</label>
                <p>{{ user?.district || 'Awaiting Selection' }}</p>
              </div>
              
              <div class="info-group md:col-span-2 bg-emerald-50/50 p-8 rounded-[2.5rem] border border-emerald-100">
                <label class="!text-emerald-600">Geo-Location Dispatch Point 📍</label>
                <p class="text-xl text-emerald-900 mt-2">{{ user?.location || 'Coordinate trace missing' }}</p>
              </div>

              <!-- Footer Status -->
              <div class="md:col-span-2 pt-10 border-t border-slate-100 flex items-center gap-4">
                <div class="flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-[10px] font-black tracking-widest uppercase">
                  <span class="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse"></span> 
                  Identity Secured
                </div>
                <p class="text-[9px] font-bold text-slate-400 uppercase tracking-widest italic">
                  All modifications are recorded in the global trace logs.
                </p>
              </div>
            </div>

            <!-- ============== EDIT MODE ============== -->
            <div *ngIf="editMode" class="space-y-8 flex-1 animate-slide-up">
              
              <!-- Form Fields Container -->
              <div class="grid grid-cols-1 md:grid-cols-2 gap-8 bg-slate-50/80 p-10 rounded-[2.5rem] border border-slate-200">
                
                <!-- Full Name -->
                <div class="form-item md:col-span-2">
                  <label for="editName">Full Network Identity Name</label>
                  <input 
                    type="text" 
                    id="editName"
                    name="editName"
                    [(ngModel)]="editableUser.name" 
                    placeholder="Enter your full name"
                    autocomplete="name">
                </div>

                <!-- Phone -->
                <div class="form-item">
                  <label for="editPhone">Secure Phone Link</label>
                  <input 
                    type="tel" 
                    id="editPhone"
                    name="editPhone"
                    [(ngModel)]="editableUser.phone" 
                    placeholder="+91 XXXXX XXXXX"
                    autocomplete="tel">
                </div>

                <!-- Email (Disabled) -->
                <div class="form-item opacity-60">
                  <label for="editEmail">System Email (Immutable)</label>
                  <input 
                    type="email" 
                    id="editEmail"
                    name="editEmail"
                    [value]="user?.email || ''" 
                    disabled 
                    class="!bg-slate-200/50 !cursor-not-allowed"
                    autocomplete="email">
                </div>

                <!-- State -->
                <div class="form-item">
                  <label for="editState">Operational State Hub</label>
                  <input 
                    type="text" 
                    id="editState"
                    name="editState"
                    [(ngModel)]="editableUser.state" 
                    placeholder="Enter state name"
                    autocomplete="address-level1">
                </div>

                <!-- District -->
                <div class="form-item">
                  <label for="editDistrict">District Connectivity Center</label>
                  <input 
                    type="text" 
                    id="editDistrict"
                    name="editDistrict"
                    [(ngModel)]="editableUser.district" 
                    placeholder="Enter district name"
                    autocomplete="address-level2">
                </div>

                <!-- Location with GPS -->
                <div class="form-item md:col-span-2">
                  <label for="editLocation">Precise Farm/Dispatch Location Coordinates</label>
                  <div class="flex gap-3">
                    <textarea 
                      id="editLocation"
                      name="editLocation"
                      [(ngModel)]="editableUser.location" 
                      class="h-32 flex-1 resize-none" 
                      placeholder="Enter detailed street address or farm coordinates for real-time tracking..."></textarea>
                    
                    <div class="flex flex-col gap-2 min-w-[140px]">
                      <!-- GPS Detect Button -->
                      <button 
                        type="button" 
                        (click)="detectGPS()" 
                        [disabled]="gpsDetecting"
                        class="flex-1 px-4 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all duration-300 active:scale-95 shadow-lg flex items-center justify-center gap-2"
                        [ngClass]="gpsDetecting 
                          ? 'bg-amber-100 text-amber-700 border-2 border-amber-200 cursor-wait' 
                          : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-500/20'">
                        <span *ngIf="gpsDetecting" class="w-4 h-4 border-2 border-amber-400/30 border-t-amber-600 rounded-full animate-spin"></span>
                        <span *ngIf="!gpsDetecting">📍</span>
                        {{ gpsDetecting ? 'Detecting...' : 'Detect GPS' }}
                      </button>
                      
                      <!-- GPS Success -->
                      <div *ngIf="gpsCoords" class="text-[9px] font-bold text-emerald-600 bg-emerald-50 rounded-xl p-2 border border-emerald-100 text-center">
                        ✅ {{ gpsCoords }}
                      </div>
                      
                      <!-- GPS Error -->
                      <div *ngIf="gpsError" class="text-[9px] font-bold text-red-600 bg-red-50 rounded-xl p-2 border border-red-100 text-center">
                        ⚠️ {{ gpsError }}
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              <!-- Status Message -->
              <div *ngIf="statusMessage" 
                   class="p-6 rounded-2xl border flex items-center gap-4 text-xs font-black uppercase tracking-widest transition-all duration-300"
                   [ngClass]="statusType === 'success' 
                     ? 'bg-emerald-100 text-emerald-800 border-emerald-200' 
                     : 'bg-red-100 text-red-800 border-red-200'">
                <span class="text-xl">{{ statusType === 'success' ? '✅' : '⚠️' }}</span>
                {{ statusMessage }}
              </div>

              <!-- Action Buttons -->
              <div class="flex flex-col sm:flex-row justify-end gap-4 pt-8 border-t border-slate-200">
                <button 
                  type="button" 
                  (click)="cancelEdit()" 
                  [disabled]="saving" 
                  class="px-8 py-4 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all duration-300 disabled:opacity-50">
                  Discard Changes
                </button>
                
                <button 
                  type="button" 
                  (click)="saveProfile()" 
                  [disabled]="saving" 
                  class="px-12 py-4 rounded-2xl bg-slate-900 text-white font-black text-[10px] uppercase tracking-[0.2em] shadow-2xl hover:bg-emerald-600 transition-all duration-300 flex items-center justify-center gap-3 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed">
                  <span *ngIf="saving" class="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></span>
                  {{ saving ? 'Transmitting Data...' : 'Synchronize Identity Profile' }}
                </button>
              </div>

            </div>

          </div>
        </div>

      </div>
    </div>
  `,
  styles: [`
    /* Animation */
    .animate-slide-up {
      animation: slideUp 0.4s ease-out;
    }
    
    @keyframes slideUp {
      from {
        opacity: 0;
        transform: translateY(20px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    /* Info Group Styles */
    .info-group label {
      display: block;
      font-size: 10px;
      font-weight: 950;
      text-transform: uppercase;
      letter-spacing: 0.15em;
      color: #94a3b8;
      margin-bottom: 0.75rem;
    }
    
    .info-group p {
      font-size: 1.25rem;
      font-weight: 900;
      color: #0f172a;
      letter-spacing: -0.02em;
    }

    /* Form Item Styles */
    .form-item label {
      display: block;
      font-size: 10px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: #64748b;
      margin-bottom: 0.75rem;
      padding-left: 0.5rem;
    }
    
    .form-item input,
    .form-item textarea {
      width: 100%;
      background: white;
      border: 2px solid #e2e8f0;
      border-radius: 1.5rem;
      padding: 1.25rem 1.5rem;
      font-weight: 800;
      font-size: 1rem;
      color: #0f172a;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
    }
    
    .form-item input:focus,
    .form-item textarea:focus {
      outline: none;
      border-color: #10b981;
      box-shadow: 0 0 0 5px rgba(16, 185, 129, 0.1);
    }
    
    .form-item input:disabled {
      background: rgba(226, 232, 240, 0.5);
      cursor: not-allowed;
      color: #64748b;
    }
    
    .form-item textarea {
      resize: none;
    }

    /* Placeholder Styles */
    ::placeholder {
      color: #cbd5e1;
      font-weight: 500;
    }

    /* Custom Scrollbar */
    ::-webkit-scrollbar {
      width: 6px;
    }
    
    ::-webkit-scrollbar-track {
      background: #f1f5f9;
      border-radius: 3px;
    }
    
    ::-webkit-scrollbar-thumb {
      background: #cbd5e1;
      border-radius: 3px;
    }
    
    ::-webkit-scrollbar-thumb:hover {
      background: #94a3b8;
    }
  `]
})
export class ProfileComponent implements OnInit, OnDestroy {

  // ViewChild for file input
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  // User Data
  user: any = null;
  editableUser: any = {};

  // UI State
  editMode: boolean = false;
  saving: boolean = false;
  statusMessage: string = '';
  statusType: 'success' | 'error' = 'success';

  // Image Upload
  selectedImage: File | null = null;
  imagePreview: string | null = null;

  // GPS Detection
  gpsDetecting: boolean = false;
  gpsCoords: string = '';
  gpsError: string = '';

  // Subscription Management
  private destroy$ = new Subject<void>();

  constructor(
    private auth: AuthService,
    private http: HttpClient,
    private cd: ChangeDetectorRef,
    private zone: NgZone
  ) {
    console.log('[ProfileComponent] Constructor called');
  }

  ngOnInit(): void {
    console.log('[ProfileComponent] ngOnInit called');
    this.loadUserData();
  }

  ngOnDestroy(): void {
    console.log('[ProfileComponent] ngOnDestroy called');
    this.destroy$.next();
    this.destroy$.complete();
    
    // Clean up image preview URL
    if (this.imagePreview) {
      URL.revokeObjectURL(this.imagePreview);
    }
  }

  /**
   * Load user data from AuthService
   */
  private loadUserData(): void {
    this.auth.user$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (user) => {
        console.log('[ProfileComponent] User data received:', user);
        this.zone.run(() => {
          this.user = user;
          if (user && !this.editMode) {
            this.initEditableUser();
          }
          this.cd.detectChanges();
        });
      },
      error: (err) => {
        console.error('[ProfileComponent] Error loading user:', err);
      }
    });
  }

  /**
   * Initialize editable user object with current user data
   */
  private initEditableUser(): void {
    this.editableUser = {
      name: this.user?.name || '',
      phone: this.user?.phone || '',
      state: this.user?.state || '',
      district: this.user?.district || '',
      location: this.user?.location || '',
      profileImageUrl: this.user?.profileImageUrl || ''
    };
    console.log('[ProfileComponent] Editable user initialized:', this.editableUser);
  }

  /**
   * Start edit mode
   */
  startEdit(): void {
    console.log('[ProfileComponent] ========== START EDIT ==========');
    
    this.zone.run(() => {
      // Reset state
      this.statusMessage = '';
      this.gpsCoords = '';
      this.gpsError = '';
      this.selectedImage = null;
      this.imagePreview = null;
      
      // Initialize form data
      this.initEditableUser();
      
      // Enable edit mode
      this.editMode = true;
      
      console.log('[ProfileComponent] Edit mode enabled:', this.editMode);
      console.log('[ProfileComponent] Editable user:', this.editableUser);
      
      // Force change detection
      this.cd.markForCheck();
      this.cd.detectChanges();
    });
  }

  /**
   * Cancel edit mode
   */
  cancelEdit(): void {
    console.log('[ProfileComponent] ========== CANCEL EDIT ==========');
    
    this.zone.run(() => {
      // Reset all state
      this.editMode = false;
      this.statusMessage = '';
      this.selectedImage = null;
      this.gpsCoords = '';
      this.gpsError = '';
      this.saving = false;
      
      // Clean up image preview
      if (this.imagePreview) {
        URL.revokeObjectURL(this.imagePreview);
        this.imagePreview = null;
      }
      
      // Reset form to original data
      this.initEditableUser();
      
      console.log('[ProfileComponent] Edit mode cancelled:', this.editMode);
      
      // Force change detection
      this.cd.markForCheck();
      this.cd.detectChanges();
    });
  }

  /**
   * Handle avatar click - open file picker in edit mode
   */
  onAvatarClick(): void {
    console.log('[ProfileComponent] Avatar clicked, editMode:', this.editMode);
    
    if (this.editMode && this.fileInput) {
      this.fileInput.nativeElement.click();
    }
  }

  /**
   * Handle image file selection
   */
  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input?.files?.[0];
    
    if (file) {
      console.log('[ProfileComponent] Image selected:', file.name, file.type, file.size);
      
      // Validate file type
      const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        this.zone.run(() => {
          this.statusMessage = 'Invalid file type. Please select a JPG, PNG, or WebP image.';
          this.statusType = 'error';
          this.cd.detectChanges();
        });
        return;
      }
      
      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024;
      if (file.size > maxSize) {
        this.zone.run(() => {
          this.statusMessage = 'File too large. Maximum size is 5MB.';
          this.statusType = 'error';
          this.cd.detectChanges();
        });
        return;
      }
      
      this.zone.run(() => {
        // Clean up previous preview
        if (this.imagePreview) {
          URL.revokeObjectURL(this.imagePreview);
        }
        
        this.selectedImage = file;
        this.imagePreview = URL.createObjectURL(file);
        this.statusMessage = `Image "${file.name}" ready for upload.`;
        this.statusType = 'success';
        
        console.log('[ProfileComponent] Image preview created');
        this.cd.detectChanges();
      });
    }
    
    // Reset input value to allow selecting same file again
    input.value = '';
  }

  /**
   * Handle image load error
   */
  onImageError(event: Event): void {
    console.warn('[ProfileComponent] Image failed to load');
    const img = event.target as HTMLImageElement;
    img.style.display = 'none';
  }

  /**
   * Get full image URL
   */
  getFullImageUrl(path: string): string {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    
    // Build full URL from API base
    const apiBase = environment.apiUrl.replace('/api', '');
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${apiBase}${cleanPath}`;
  }

  /**
   * Get user initials for avatar fallback
   */
  getInitials(): string {
    if (!this.user?.name) return 'U';
    
    const nameParts = this.user.name.trim().split(/\s+/);
    if (nameParts.length >= 2) {
      return (nameParts[0][0] + nameParts[nameParts.length - 1][0]).toUpperCase();
    }
    return nameParts[0].substring(0, 2).toUpperCase();
  }

  /**
   * Detect GPS location
   */
  detectGPS(): void {
    console.log('[ProfileComponent] GPS detection started');
    
    if (!navigator.geolocation) {
      this.zone.run(() => {
        this.gpsError = 'GPS not supported by your browser';
        this.cd.detectChanges();
      });
      return;
    }
    
    this.zone.run(() => {
      this.gpsDetecting = true;
      this.gpsError = '';
      this.gpsCoords = '';
      this.cd.detectChanges();
    });
    
    navigator.geolocation.getCurrentPosition(
      // Success callback
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        
        console.log('[ProfileComponent] GPS position:', lat, lng);
        
        this.zone.run(() => {
          this.gpsCoords = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
          this.cd.detectChanges();
        });
        
        // Perform reverse geocoding
        this.reverseGeocode(lat, lng);
      },
      // Error callback
      (error) => {
        console.error('[ProfileComponent] GPS error:', error);
        
        this.zone.run(() => {
          this.gpsDetecting = false;
          
          switch (error.code) {
            case error.PERMISSION_DENIED:
              this.gpsError = 'Location access denied. Enable GPS in settings.';
              break;
            case error.POSITION_UNAVAILABLE:
              this.gpsError = 'Location unavailable. Try again later.';
              break;
            case error.TIMEOUT:
              this.gpsError = 'Location request timed out. Try again.';
              break;
            default:
              this.gpsError = 'Unable to get location.';
          }
          
          this.cd.detectChanges();
        });
      },
      // Options
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0
      }
    );
  }

  /**
   * Reverse geocode coordinates to address using OpenStreetMap Nominatim
   */
  private reverseGeocode(lat: number, lng: number): void {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`;
    
    console.log('[ProfileComponent] Reverse geocoding:', url);
    
    this.http.get<any>(url, {
      headers: {
        'Accept': 'application/json'
      }
    }).subscribe({
      next: (data) => {
        console.log('[ProfileComponent] Geocode result:', data);
        
        this.zone.run(() => {
          const address = data?.address;
          
          if (address) {
            // Extract state
            const state = address.state || address.region || address.state_district || '';
            
            // Extract district
            const district = address.county || address.state_district || address.city_district || address.city || '';
            
            // Build location string
            const locationParts: string[] = [];
            
            // Add specific location details
            const village = address.village || address.hamlet || address.suburb || address.neighbourhood;
            const town = address.town || address.city;
            
            if (village) locationParts.push(village);
            if (town && town !== village) locationParts.push(town);
            if (district && !locationParts.includes(district)) locationParts.push(district);
            if (state && !locationParts.includes(state)) locationParts.push(state);
            if (address.postcode) locationParts.push(address.postcode);
            
            const locationString = locationParts.length > 0 
              ? locationParts.join(', ') 
              : data.display_name || `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
            
            // Update form fields
            this.editableUser.state = state;
            this.editableUser.district = district;
            this.editableUser.location = locationString;
            
            this.statusMessage = `📍 Location detected successfully!`;
            this.statusType = 'success';
          } else {
            // Fallback to coordinates
            this.editableUser.location = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
          }
          
          this.gpsDetecting = false;
          this.cd.detectChanges();
        });
      },
      error: (err) => {
        console.warn('[ProfileComponent] Geocode failed:', err);
        
        this.zone.run(() => {
          // Fallback to raw coordinates
          this.editableUser.location = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
          this.gpsDetecting = false;
          this.statusMessage = 'Location coordinates captured (address lookup unavailable)';
          this.statusType = 'success';
          this.cd.detectChanges();
        });
      }
    });
  }

  /**
   * Save profile changes
   */
  async saveProfile(): Promise<void> {
    console.log('[ProfileComponent] ========== SAVE PROFILE ==========');
    console.log('[ProfileComponent] User ID:', this.user?.id);
    console.log('[ProfileComponent] Editable data:', this.editableUser);
    
    // Validate user ID
    if (!this.user?.id) {
      this.zone.run(() => {
        this.statusMessage = 'Error: User not found. Please refresh the page.';
        this.statusType = 'error';
        this.cd.detectChanges();
      });
      return;
    }
    
    // Start saving
    this.zone.run(() => {
      this.saving = true;
      this.statusMessage = '';
      this.cd.detectChanges();
    });
    
    try {
      let profileImageUrl = this.editableUser.profileImageUrl;
      
      // Step 1: Upload image if selected
      if (this.selectedImage) {
        console.log('[ProfileComponent] Uploading image...');
        
        const formData = new FormData();
        formData.append('image', this.selectedImage);
        
        try {
          const uploadResponse: any = await this.http.post(
            `${environment.apiUrl}/users/${this.user.id}/upload-profile-image`,
            formData
          ).toPromise();
          
          console.log('[ProfileComponent] Image upload response:', uploadResponse);
          
          if (uploadResponse?.success || uploadResponse?.data) {
            profileImageUrl = uploadResponse.data || uploadResponse.profileImageUrl || uploadResponse.url;
            console.log('[ProfileComponent] New image URL:', profileImageUrl);
          }
        } catch (uploadError) {
          console.error('[ProfileComponent] Image upload failed:', uploadError);
          // Continue with profile update even if image fails
        }
      }
      
      // Step 2: Build update payload
      const payload = {
        name: this.editableUser.name?.trim() || '',
        phone: this.editableUser.phone?.trim() || '',
        state: this.editableUser.state?.trim() || '',
        district: this.editableUser.district?.trim() || '',
        location: this.editableUser.location?.trim() || '',
        profileImageUrl: profileImageUrl || ''
      };
      
      console.log('[ProfileComponent] Update payload:', payload);
      
      // Step 3: Send update request
      const updatedUser = await this.auth.updateProfile(this.user.id, payload);
      console.log('[ProfileComponent] Profile updated successfully:', updatedUser);
      
      // Success
      this.zone.run(() => {
        this.statusMessage = '✅ Profile updated successfully!';
        this.statusType = 'success';
        this.saving = false;
        this.selectedImage = null;
        
        // Clean up image preview
        if (this.imagePreview) {
          URL.revokeObjectURL(this.imagePreview);
          this.imagePreview = null;
        }
        
        this.cd.detectChanges();
      });
      
      // Exit edit mode after delay
      setTimeout(() => {
        this.zone.run(() => {
          this.editMode = false;
          this.statusMessage = '';
          this.cd.detectChanges();
        });
      }, 2000);
      
    } catch (error: any) {
      console.error('[ProfileComponent] Save failed:', error);
      
      this.zone.run(() => {
        this.statusMessage = error?.error?.message || error?.message || 'Failed to update profile. Please try again.';
        this.statusType = 'error';
        this.saving = false;
        this.cd.detectChanges();
      });
    }
  }
}