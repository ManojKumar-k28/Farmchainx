import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, interval } from 'rxjs';
import { map, catchError, tap, switchMap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

interface ApiHealth {
  backend: boolean;
  lastChecked: Date;
  responseTime: number;
}

@Injectable({
  providedIn: 'root'
})
export class ApiHealthService {
  private health$ = new BehaviorSubject<ApiHealth>({
    backend: false,
    lastChecked: new Date(),
    responseTime: 0
  });

  constructor(private http: HttpClient) {
    this.startHealthChecks();
  }

  /**
   * Start periodic health checks every 30 seconds
   */
  private startHealthChecks(): void {
    interval(30000).pipe(
      switchMap(() => this.checkBackendHealth())
    ).subscribe();
  }

  /**
   * Check if backend API is responding
   */
  checkBackendHealth(): Observable<boolean> {
    const startTime = performance.now();
    
    return this.http.get(`${environment.apiUrl}/health`, {
      responseType: 'text'
    }).pipe(
      tap(() => {
        const responseTime = performance.now() - startTime;
        console.log(`[API Health] Backend is healthy (${responseTime.toFixed(2)}ms)`);
        this.health$.next({
          backend: true,
          lastChecked: new Date(),
          responseTime
        });
      }),
      map(() => true),
      catchError(error => {
        console.error('[API Health] Backend is unavailable:', error);
        this.health$.next({
          backend: false,
          lastChecked: new Date(),
          responseTime: 0
        });
        return [false];
      })
    );
  }

  /**
   * Get current health status
   */
  getHealthStatus(): Observable<ApiHealth> {
    return this.health$.asObservable();
  }

  /**
   * Get current health value
   */
  isBackendHealthy(): boolean {
    return this.health$.value.backend;
  }
}
