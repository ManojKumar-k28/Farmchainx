// src/app/core/services/notification.service.ts
import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { ApiResponse } from './api.service';

import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class NotificationService {

  private API = `${environment.apiUrl}/notifications`;

  constructor(private http: HttpClient) { }

  subscribeToEvents(): Observable<any> {
    return new Observable(observer => {
      const eventSource = new EventSource(`${this.API}/stream`);
      
      eventSource.addEventListener('NOTIFICATION_PUSHED', (event: any) => {
        try {
          const data = JSON.parse(event.data);
          observer.next(data);
        } catch (e) {
          observer.next(event.data);
        }
      });

      eventSource.onerror = (error) => observer.error(error);
      
      return () => eventSource.close();
    });
  }

  getUserNotifications(userId: string, role: string): Observable<any> {
    const params = new HttpParams().set('userId', userId).set('role', role);
    return this.http.get<ApiResponse<any>>(this.API, { params }).pipe(
      map(res => res.data)
    );
  }

  getUnreadCount(userId: string, role: string): Observable<number> {
    const params = new HttpParams().set('userId', userId).set('role', role);
    return this.http.get<ApiResponse<number>>(`${this.API}/count`, { params }).pipe(
      map(res => res.data)
    );
  }

  markAsRead(notificationId: number): Observable<any> {
    return this.http.patch<ApiResponse<any>>(`${this.API}/${notificationId}/read`, {});
  }

  markAllAsRead(userId: string, role: string): Observable<any> {
    const params = new HttpParams().set('userId', userId).set('role', role);
    return this.http.patch<ApiResponse<any>>(`${this.API}/read-all`, {}, { params });
  }

  deleteNotification(notificationId: number): Observable<any> {
    return this.http.delete<ApiResponse<any>>(`${this.API}/${notificationId}`);
  }
}
