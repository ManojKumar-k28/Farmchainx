import { Component, ChangeDetectorRef, NgZone, OnDestroy } from '@angular/core';
import { CommonModule, Location } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { forkJoin, catchError, of, timeout, Subject, takeUntil } from 'rxjs';
import { FarmerAIService } from '../../core/services/farmer-ai.service';

interface GeocodingAddress {
  state?: string;
  region?: string;
  state_district?: string;
  county?: string;
  city_district?: string;
  city?: string;
  town?: string;
  village?: string;
  hamlet?: string;
  suburb?: string;
  neighbourhood?: string;
  postcode?: string;
}

interface GeocodingResponse {
  address?: GeocodingAddress;
  display_name?: string;
}

@Component({
  selector: 'app-farmer-ai',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule],
  templateUrl: './farmer-ai.component.html',
  styleUrls: ['./farmer-ai.component.css']
})
export class FarmerAIComponent implements OnDestroy {
  farmingForm: FormGroup;

  // Results
  guide: any = null;
  suitabilityResult: any = null;

  // Loading States
  loading = false;
  suitabilityLoading = false;
  error = '';

  // GPS States
  gpsLoading = false;
  gpsError = '';
  gpsSuccess = '';
  gpsCoords = '';

  // Temperature detection
  tempLoading = false;
  tempDetected = false;

  private destroy$ = new Subject<void>();

  popularCrops = [
    { name: 'Rice', icon: '🌾', color: 'bg-green-100' },
    { name: 'Wheat', icon: '🌾', color: 'bg-amber-100' },
    { name: 'Tomato', icon: '🍅', color: 'bg-red-100' },
    { name: 'Potato', icon: '🥔', color: 'bg-purple-100' },
    { name: 'Cotton', icon: '🧵', color: 'bg-white' },
    { name: 'Sugarcane', icon: '🎋', color: 'bg-green-50' },
    { name: 'Maize', icon: '🌽', color: 'bg-yellow-100' },
    { name: 'Soybean', icon: '🫘', color: 'bg-amber-50' },
    { name: 'Onion', icon: '🧅', color: 'bg-pink-100' },
    { name: 'Groundnut', icon: '🥜', color: 'bg-orange-100' },
    { name: 'Chilli', icon: '🌶️', color: 'bg-red-50' },
    { name: 'Banana', icon: '🍌', color: 'bg-yellow-50' }
  ];

  // Indian States for validation/suggestions
  indianStates = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
    'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
    'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
    'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
  ];

  constructor(
    private fb: FormBuilder,
    private farmerAI: FarmerAIService,
    private cdr: ChangeDetectorRef,
    private location: Location,
    private router: Router,
    private http: HttpClient,
    private zone: NgZone
  ) {
    this.farmingForm = this.fb.group({
      cropName: ['', Validators.required],
      state: ['', Validators.required],
      district: ['', Validators.required],
      soilType: ['', Validators.required],
      temp: ['', Validators.required],
      season: [this.getCurrentSeason()]
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  goBack(): void {
    this.location.back();
  }

  goToDashboard(): void {
    this.router.navigate(['/farmer/dashboard']);
  }

  getCurrentSeason(): string {
    const month = new Date().getMonth();
    if (month >= 5 && month <= 10) return 'Kharif (Monsoon)';
    if (month >= 11 || month <= 2) return 'Rabi (Winter)';
    return 'Zaid (Summer)';
  }

  // ==================== GPS DETECTION ====================

  /**
   * Main GPS detection method
   */
  detectLocation(): void {
    console.log('[FarmerAI] 📍 Starting GPS detection...');

    if (!navigator.geolocation) {
      this.zone.run(() => {
        this.gpsError = 'GPS is not supported by your browser. Please enter location manually.';
        this.cdr.detectChanges();
      });
      return;
    }

    this.zone.run(() => {
      this.gpsLoading = true;
      this.gpsError = '';
      this.gpsSuccess = '';
      this.gpsCoords = '';
      this.cdr.detectChanges();
    });

    navigator.geolocation.getCurrentPosition(
      // Success callback
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        console.log('[FarmerAI] ✅ GPS Position:', lat, lng);

        this.zone.run(() => {
          this.gpsCoords = `${lat.toFixed(6)}, ${lng.toFixed(6)}`;
          this.cdr.detectChanges();
        });

        // Reverse geocode to get state and district
        this.reverseGeocode(lat, lng);

        // Also fetch current temperature
        this.fetchCurrentTemperature(lat, lng);
      },
      // Error callback
      (error) => {
        console.error('[FarmerAI] ❌ GPS Error:', error);

        this.zone.run(() => {
          this.gpsLoading = false;

          switch (error.code) {
            case error.PERMISSION_DENIED:
              this.gpsError = 'Location access denied. Please enable GPS in your browser settings.';
              break;
            case error.POSITION_UNAVAILABLE:
              this.gpsError = 'Location unavailable. Please check your GPS/network connection.';
              break;
            case error.TIMEOUT:
              this.gpsError = 'Location request timed out. Please try again.';
              break;
            default:
              this.gpsError = 'Unable to detect location. Please enter manually.';
          }

          this.cdr.detectChanges();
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
   * Reverse geocode coordinates to get state and district
   */
  private reverseGeocode(lat: number, lng: number): void {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=10&addressdetails=1`;

    console.log('[FarmerAI] 🔍 Reverse geocoding:', url);

    this.http.get<GeocodingResponse>(url, {
      headers: {
        'Accept': 'application/json',
        'User-Agent': 'FarmConnect-AI-Assistant'
      }
    }).pipe(
      timeout(10000),
      takeUntil(this.destroy$),
      catchError((err) => {
        console.error('[FarmerAI] Geocoding error:', err);
        return of(null);
      })
    ).subscribe({
      next: (data) => {
        this.zone.run(() => {
          if (data?.address) {
            const address = data.address;

            // Extract state (handle different response formats)
            let state = address.state || address.region || '';

            // Clean up state name (remove "State" suffix if present)
            state = state.replace(/\s*State$/i, '').trim();

            // Extract district
            let district = address.state_district ||
              address.county ||
              address.city_district ||
              address.city ||
              address.town ||
              '';

            // Clean up district name
            district = district.replace(/\s*District$/i, '').trim();

            console.log('[FarmerAI] 📍 Detected:', { state, district });

            // Update form
            this.farmingForm.patchValue({
              state: state,
              district: district
            });

            this.gpsSuccess = `📍 Location detected: ${district}, ${state}`;
            this.gpsLoading = false;

            console.log('[FarmerAI] ✅ Form updated with location');
          } else {
            this.gpsError = 'Could not determine location details. Please enter manually.';
            this.gpsLoading = false;
          }

          this.cdr.detectChanges();
        });
      },
      error: (err) => {
        console.error('[FarmerAI] Geocoding failed:', err);
        this.zone.run(() => {
          this.gpsError = 'Location lookup failed. Please enter manually.';
          this.gpsLoading = false;
          this.cdr.detectChanges();
        });
      }
    });
  }

  /**
   * Fetch current temperature using Open-Meteo API (free, no API key needed)
   */
  private fetchCurrentTemperature(lat: number, lng: number): void {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true`;

    console.log('[FarmerAI] 🌡️ Fetching temperature...');

    this.zone.run(() => {
      this.tempLoading = true;
      this.cdr.detectChanges();
    });

    this.http.get<any>(url).pipe(
      timeout(10000),
      takeUntil(this.destroy$),
      catchError((err) => {
        console.error('[FarmerAI] Temperature fetch error:', err);
        return of(null);
      })
    ).subscribe({
      next: (data) => {
        this.zone.run(() => {
          if (data?.current_weather?.temperature !== undefined) {
            const temp = Math.round(data.current_weather.temperature);
            console.log('[FarmerAI] 🌡️ Current temperature:', temp, '°C');

            this.farmingForm.patchValue({
              temp: temp.toString()
            });

            this.tempDetected = true;

            // Update success message
            if (this.gpsSuccess) {
              this.gpsSuccess += ` | 🌡️ ${temp}°C`;
            }
          }

          this.tempLoading = false;
          this.cdr.detectChanges();
        });
      },
      error: (err) => {
        console.error('[FarmerAI] Temperature fetch failed:', err);
        this.zone.run(() => {
          this.tempLoading = false;
          this.cdr.detectChanges();
        });
      }
    });
  }

  /**
   * Detect soil type based on location (simplified estimation)
   */
  detectSoilType(): void {
    const state = this.farmingForm.get('state')?.value?.toLowerCase() || '';

    // Basic soil type mapping for Indian states
    const soilMapping: { [key: string]: string } = {
      'maharashtra': 'Black Cotton Soil (Regur)',
      'gujarat': 'Black Soil / Alluvial',
      'madhya pradesh': 'Black Soil',
      'karnataka': 'Red Soil / Black Soil',
      'andhra pradesh': 'Red Soil / Black Soil',
      'telangana': 'Red Soil / Black Soil',
      'tamil nadu': 'Red Soil / Alluvial',
      'kerala': 'Laterite Soil',
      'punjab': 'Alluvial Soil',
      'haryana': 'Alluvial Soil',
      'uttar pradesh': 'Alluvial Soil',
      'bihar': 'Alluvial Soil',
      'west bengal': 'Alluvial Soil / Deltaic',
      'rajasthan': 'Desert Soil / Arid',
      'odisha': 'Red Soil / Laterite',
      'jharkhand': 'Red Soil',
      'chhattisgarh': 'Red & Yellow Soil',
      'assam': 'Alluvial Soil',
      'himachal pradesh': 'Mountain Soil',
      'uttarakhand': 'Mountain Soil / Forest'
    };

    // Find matching soil type
    let detectedSoil = 'Loamy Soil'; // Default
    for (const [stateName, soil] of Object.entries(soilMapping)) {
      if (state.includes(stateName) || stateName.includes(state)) {
        detectedSoil = soil;
        break;
      }
    }

    this.farmingForm.patchValue({
      soilType: detectedSoil
    });

    this.cdr.detectChanges();
  }

  /**
   * Auto-detect all environmental factors
   */
  detectAllEnvironmentFactors(): void {
    console.log('[FarmerAI] 🔄 Detecting all environmental factors...');

    // First detect location, which will trigger temperature detection
    this.detectLocation();

    // Soil type will be detected after location is set
    // We'll call it with a small delay to ensure state is populated
    setTimeout(() => {
      if (this.farmingForm.get('state')?.value) {
        this.detectSoilType();
      }
    }, 2000);
  }

  // ==================== FORM SUBMISSION ====================

  onSubmit(): void {
    if (this.farmingForm.invalid || this.loading) return;

    this.loading = true;
    this.suitabilityLoading = true;
    this.error = "";
    this.guide = null;
    this.suitabilityResult = null;

    const formData = this.farmingForm.value;
    const cropName = formData.cropName;
    const location = formData.district;

    console.log("🚀 Starting Comprehensive Analysis for:", cropName);
    console.log("📍 Location:", formData.state, formData.district);
    console.log("🌡️ Temperature:", formData.temp, "°C");
    console.log("🌱 Soil Type:", formData.soilType);
    console.time("AI_Analysis");

    forkJoin({
      guide: this.farmerAI.getFarmingGuide(cropName, location).pipe(
        timeout(30000),
        catchError((err) => {
          console.error("❌ Guide Error:", err);
          return of(this.getFallbackGuide(cropName));
        })
      ),
      suitability: this.farmerAI.getSowingSuitability(formData).pipe(
        timeout(30000),
        catchError((err) => {
          console.error("❌ Suitability Error:", err);
          return of(null);
        })
      ),
    }).subscribe({
      next: (results) => {
        console.log("✅ AI Analysis Results Received:", results);
        this.guide = results.guide;
        this.suitabilityResult = results.suitability;

        if (this.guide && (!this.guide.success || !this.guide.data)) {
          console.warn("⚠️ Guide data appears incomplete");
        }

        if (!this.guide?.success && !this.suitabilityResult) {
          this.error = "AI analysis is taking longer than usual. Please try again.";
        }
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error("🔥 Overall AI Request Failure:", err);
        this.error = "Connection issue. Please verify your internet and try again.";
        this.loading = false;
        this.suitabilityLoading = false;
        this.cdr.detectChanges();
      },
      complete: () => {
        console.timeEnd("AI_Analysis");
        console.log("🏁 AI Analysis Flow Complete");
        this.loading = false;
        this.suitabilityLoading = false;
        this.cdr.detectChanges();
      },
    });
  }

  selectCrop(cropName: string): void {
    this.farmingForm.patchValue({ cropName: cropName });

    if (this.farmingForm.valid) {
      this.onSubmit();
    } else {
      // Scroll to form and highlight missing fields
      const formElement = document.getElementById('farming-form');
      if (formElement) {
        formElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }

      // Show helper message
      this.gpsSuccess = '';
      this.gpsError = 'Please fill in location details or click "Detect My Location" button.';
      this.cdr.detectChanges();
    }
  }

  /**
   * Clear form and results
   */
  clearForm(): void {
    this.farmingForm.reset({
      cropName: '',
      state: '',
      district: '',
      soilType: '',
      temp: '',
      season: this.getCurrentSeason()
    });

    this.guide = null;
    this.suitabilityResult = null;
    this.error = '';
    this.gpsSuccess = '';
    this.gpsError = '';
    this.gpsCoords = '';
    this.tempDetected = false;

    this.cdr.detectChanges();
  }

  private getFallbackGuide(cropName: string): any {
    return {
      cropName: cropName,
      success: false,
      message: 'Using local farming knowledge',
      data: {
        crop_name: cropName,
        best_season: 'Kharif/Rabi',
        growth_duration: '90-120 days',
        yield_per_acre: 'Loading...',
        current_market_price: 'Check Mandi',
        soil_type: 'Loamy/Black',
        water_requirement: 'Moderate',
        message: 'AI service temporarily unavailable. Showing standard farming knowledge.'
      }
    };
  }

  /**
   * Check if GPS is supported
   */
  get isGPSSupported(): boolean {
    return 'geolocation' in navigator;
  }

  /**
   * Check if form has location data
   */
  get hasLocationData(): boolean {
    return !!(this.farmingForm.get('state')?.value && this.farmingForm.get('district')?.value);
  }
}