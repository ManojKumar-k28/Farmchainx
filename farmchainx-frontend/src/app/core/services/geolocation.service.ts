import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export interface GeoLocationKeywords {
    city: string | null;
    state: string | null;
    district: string | null;
    suburb: string | null;
    village: string | null;
    town: string | null;
    hamlet: string | null;
    postcode: string | null;
    country: string | null;
    formattedAddress: string | null;
}

@Injectable({
    providedIn: 'root'
})
export class GeolocationService {
    // Core data signals
    location = signal<{ latitude: number, longitude: number } | null>(null);
    placeName = signal<string | null>(null);
    state = signal<string | null>(null);
    district = signal<string | null>(null);
    coordinates = signal<string | null>(null);
    
    // Status signals
    error = signal<string | null>(null);
    detecting = signal<boolean>(false);
    
    // Structured response (Keywords)
    keywords = signal<GeoLocationKeywords | null>(null);
    
    private isGpsPrecise = false;
    private detectionTimer: any;
    private pathsActive = 0;

    constructor(private http: HttpClient) { }

    /**
     * Highly Optimized Geolocation Integration
     * - Parallel IP + GPS execution
     * - Instant resolution (stops "Loading" as soon as coordinates exist)
     * - Safety breaker ensures it never hangs
     */
    getCurrentPosition() {
        this.detecting.set(true);
        this.error.set(null);
        this.isGpsPrecise = false;
        this.pathsActive = 2; // IP and GPS paths

        // Safety breaker: stop loading animation after 6 seconds no matter what
        if (this.detectionTimer) clearTimeout(this.detectionTimer);
        this.detectionTimer = setTimeout(() => this._finalizePath(), 6000);

        // 1. Instant IP-based Lookup
        this._ipFallback();

        // 2. Browser Geolocation
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    this.isGpsPrecise = true;
                    this._handleArrival(position.coords.latitude, position.coords.longitude);
                },
                (err: GeolocationPositionError) => {
                    console.warn('GPS Failure:', err.message);
                    if (err.code === err.PERMISSION_DENIED) {
                        this.error.set('Location permission denied.');
                    }
                    this._finalizePath();
                },
                {
                    enableHighAccuracy: true,
                    timeout: 4500,
                    maximumAge: 30000
                }
            );
        } else {
            this.pathsActive--;
            this._finalizePath();
        }
    }

    private _handleArrival(lat: number, lng: number) {
        this.location.set({ latitude: lat, longitude: lng });
        this.coordinates.set(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
        
        // Stop the loading spinner immediately upon any success
        this.detecting.set(false);
        if (this.detectionTimer) clearTimeout(this.detectionTimer);

        // Refine in background
        this.reverseGeocode(lat, lng);
    }

    private _finalizePath() {
        this.pathsActive--;
        // If all parallel paths (IP and GPS) failed or timed out
        if (this.pathsActive <= 0) {
            this.detecting.set(false);
            if (this.detectionTimer) clearTimeout(this.detectionTimer);
            if (!this.location()) {
                this.error.set('Could not detect location automatically.');
            }
        }
    }

    private _ipFallback() {
        // Try IP 1: ipwho.is
        this.http.get<any>('https://ipwho.is/').subscribe({
            next: (data) => {
                if (!this.isGpsPrecise && data && data.success) {
                    const kw: GeoLocationKeywords = {
                        city: data.city || null,
                        state: data.region || null,
                        district: data.city || null,
                        suburb: null,
                        village: null,
                        town: null,
                        hamlet: null,
                        postcode: data.postal || null,
                        country: data.country || null,
                        formattedAddress: `${data.city}, ${data.region}`
                    };
                    this.keywords.set(kw);
                    this.state.set(kw.state);
                    this.district.set(kw.city);
                    this.placeName.set(kw.formattedAddress);
                    
                    this._handleArrival(data.latitude, data.longitude);
                } else {
                    this._finalizePath();
                }
            },
            error: () => {
                // Try IP 2 if IP 1 fails: ipapi.co
                this.http.get<any>('https://ipapi.co/json/').subscribe({
                    next: (data) => {
                        if (!this.isGpsPrecise && data && data.latitude) {
                            this._handleArrival(data.latitude, data.longitude);
                        } else {
                            this._finalizePath();
                        }
                    },
                    error: () => this._finalizePath()
                });
            }
        });
    }

    private reverseGeocode(lat: number, lng: number): void {
        const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=12&addressdetails=1`;

        this.http.get<any>(url, {
            headers: {
                'Accept': 'application/json',
                'User-Agent': 'FarmChainX-Client-Service'
            }
        }).subscribe({
            next: (data) => {
                const addr = data?.address;
                if (addr) {
                    const kw: GeoLocationKeywords = {
                        city: addr.city || addr.town || addr.municipality || addr.suburb || null,
                        state: addr.state || addr.region || null,
                        district: addr.state_district || addr.county || addr.city_district || null,
                        suburb: addr.suburb || addr.neighbourhood || null,
                        village: addr.village || null,
                        town: addr.town || null,
                        hamlet: addr.hamlet || null,
                        postcode: addr.postcode || null,
                        country: addr.country || null,
                        formattedAddress: data.display_name || null
                    };
                    
                    this.keywords.set(kw);
                    this.state.set(kw.state);
                    this.district.set(kw.district || kw.city);
                    
                    // Specific priority: [Village/Suburb/Town], [City/District], [State]
                    const parts = [];
                    const localName = kw.village || kw.suburb || kw.hamlet || kw.town;
                    if (localName) parts.push(localName);
                    
                    const midName = kw.city || kw.district;
                    if (midName && midName !== localName) parts.push(midName);
                    
                    if (kw.state) parts.push(kw.state);
                    
                    this.placeName.set(parts.length > 0 ? parts.join(', ') : data.display_name);
                }
            },
            error: () => {}
        });
    }
}
