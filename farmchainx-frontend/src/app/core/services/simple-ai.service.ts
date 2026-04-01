import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { LanguageService } from './language.service';

@Injectable({
  providedIn: 'root'
})
export class SimpleAIService {

  constructor(
    private http: HttpClient,
    private langService: LanguageService
  ) { }

  /**
   * General farming guide for farmers.
   */
  getFarmingGuide(cropName: string, location: string = ''): Observable<any> {
    const language = this.langService.currentLanguage();
    return this.http.post<any>(`${environment.apiUrl}/ai/crop-info`, {
      cropName,
      location: location || 'India',
      language
    }).pipe(
      map(res => {
        if (res.success) {
          return {
            cropName,
            success: true,
            message: res.message || 'AI insights generated successfully',
            data: res.data
          };
        }
        throw new Error('Backend error');
      }),
      catchError((err) => {
        console.warn('Farming guide AI call failed:', err);
        return of({
          cropName,
          success: false,
          message: 'AI service is currently unavailable. Please try again shortly.',
          data: {}
        });
      })
    );
  }

  /**
   * Consumer-focused crop info — nutrition, vitamins, health benefits.
   */
  getConsumerCropInfo(cropName: string, location: string = ''): Observable<any> {
    const language = this.langService.currentLanguage();
    return this.http.post<any>(`${environment.apiUrl}/ai/consumer-crop-info`, {
      cropName,
      location: location || 'India',
      language
    }).pipe(
      map(res => {
        if (res.success) {
          return {
            cropName,
            success: true,
            message: res.message || 'AI insights generated',
            data: res.data
          };
        }
        return { success: false, data: null, message: res.message || 'Service unavailable' };
      }),
      catchError((err) => {
        console.error('Consumer AI call failed:', err);
        return of({
          cropName,
          success: false,
          message: 'AI service is temporarily unavailable.',
          data: {}
        });
      })
    );
  }
}