import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { LanguageService } from './language.service';

@Injectable({
  providedIn: 'root'
})
export class FarmerAIService {

  constructor(
    private http: HttpClient,
    private langService: LanguageService
  ) { }

  /**
   * Fetches a comprehensive farming guide for a specific crop and location.
   * Leverages backend caching and specialized prompting.
   */
  getFarmingGuide(cropName: string, location: string = ''): Observable<any> {
    const language = this.langService.currentLanguage();
    return this.http.post<any>(`${environment.apiUrl}/ai/crop-info`, {
      cropName,
      location: location || 'India',
      language
    }).pipe(
      map(res => {
        if (res.success && res.data) {
          const rawData = res.data;
          // Normalize for UI compatibility - handle both CamelCase and UPPERCASE from AI
          const normalizedData = {
            ...rawData,
            crop_name: rawData.CROP_NAME || rawData.crop_name || cropName,
            best_season: rawData.SEASON || rawData.best_season || 'Consult AI',
            planting_time: rawData.PLANTING_TIME || rawData.planting_time || '',
            harvest_time: rawData.HARVEST_TIME || rawData.harvest_time || '',
            growth_duration: rawData.CROP_DURATION || rawData.growth_duration || '',
            yield_per_acre: rawData.YIELD || rawData.yield_per_acre || '',
            current_market_price: rawData.MARKET_PRICE || rawData.current_market_price || '',
            soil_type: rawData.SOIL_TYPE || rawData.soil_type || '',
            soil_ph: rawData.SOIL_PH || rawData.soil_ph || '',
            water_requirement: rawData.WATER_REQUIREMENT || rawData.water_requirement || '',
            irrigation_method: rawData.IRRIGATION_METHOD || rawData.irrigation_method || '',
            fertilizer_schedule: rawData.FERTILIZER_SCHEDULE || rawData.fertilizer_schedule || {},
            pest_management: rawData.PEST_MANAGEMENT || rawData.pest_management || {},
            spacing: rawData.SPACING || rawData.spacing || '',
            seed_rate: rawData.SEED_RATE || rawData.seed_rate || '',
            growing_techniques: rawData.GROWING_TECHNIQUES || rawData.growing_techniques || '',
            cost_of_cultivation: rawData.COST_OF_CULTIVATION || rawData.cost_of_cultivation || '',
            expected_profit: rawData.EXPECTED_PROFIT || rawData.expected_profit || '',
            expert_tips: rawData.EXPERT_TIPS || rawData.expert_tips || [],
            government_schemes: rawData.GOVERNMENT_SCHEMES || rawData.government_schemes || '',
            health_benefits: rawData.HEALTH_BENEFITS || rawData.health_benefits || '',
            nutrition: rawData.NUTRITION || rawData.nutrition || ''
          };

          return {
            cropName,
            location: location || 'India',
            success: true,
            data: normalizedData,
            timestamp: new Date().toISOString()
          };
        }
        throw new Error(res.message);
      }),
      catchError(err => {
        console.error('Farmer AI Service Error:', err);
        return of({
          cropName,
          success: false,
          message: 'Using static farming data',
          data: this.getStaticFallback(cropName)
        });
      })
    );
  }

  /**
   * Analyzes sowing suitability, localized prices, and alternative crop suggestions.
   */
  getSowingSuitability(formData: any): Observable<any> {
    const language = this.langService.currentLanguage();
    return this.http.post<any>(`${environment.apiUrl}/ai/sowing-suitability`, {
      ...formData,
      language
    }).pipe(
      map(res => {
        if (res.success) return res.data;
        throw new Error(res.message);
      }),
      catchError(err => {
        console.error('Sowing Suitability Error:', err);
        return of(null);
      })
    );
  }

  private getStaticFallback(cropName: string): any {
    return {
      crop_name: cropName,
      best_season: 'Kharif/Rabi',
      planting_time: 'Check local calendar',
      harvest_time: 'As per maturity',
      growth_duration: '90-120 days',
      yield_per_acre: 'Loading...',
      current_market_price: 'Check Mandi',
      soil_type: 'Loamy/Black',
      soil_ph: '6.0 - 7.5',
      water_requirement: 'Moderate',
      irrigation_method: 'Drip/Sprinkler',
      spacing: 'Standard spacing',
      seed_rate: 'As per variety',
      growing_techniques: 'Modern techniques recommended',
      cost_of_cultivation: 'Approx. ₹20,000-30,000',
      expected_profit: 'Varies by market',
      government_schemes: 'Check PKVY/PM-KISAN',
      expert_tips: ['Use organic fertilizers', 'Ensure proper drainage', 'Monitor for pests'],
      message: 'AI Service temporarily unavailable. Showing general knowledge.'
    };
  }
}