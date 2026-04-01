import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp: string;
}



@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private baseUrl = `${environment.apiUrl}/admin`;

  constructor(private http: HttpClient) { }

  getAdminStats(): Observable<any> {
    return this.http.get<ApiResponse<any>>(`${this.baseUrl}/stats`).pipe(map(res => res.data));
  }

  // Users
  getFarmers(): Observable<any[]> {
    return this.http.get<ApiResponse<any[]>>(`${this.baseUrl}/farmers`).pipe(map(res => res.data));
  }

  getDistributors(): Observable<any[]> {
    return this.http.get<ApiResponse<any[]>>(`${this.baseUrl}/distributors`).pipe(map(res => res.data));
  }

  getConsumers(): Observable<any[]> {
    return this.http.get<ApiResponse<any[]>>(`${this.baseUrl}/consumers`).pipe(map(res => res.data));
  }

  getAdmins(): Observable<any[]> {
    return this.http.get<ApiResponse<any[]>>(`${this.baseUrl}/admins`).pipe(map(res => res.data));
  }

  // User actions
  blockUser(id: string): Observable<any> {
    return this.http.put<ApiResponse<any>>(`${this.baseUrl}/users/${id}/block`, {});
  }

  unblockUser(id: string): Observable<any> {
    return this.http.put<ApiResponse<any>>(`${this.baseUrl}/users/${id}/unblock`, {});
  }

  updateUserRole(id: string, role: string): Observable<any> {
    return this.http.put<ApiResponse<any>>(`${this.baseUrl}/users/${id}/role`, { role: role });
  }

  // Crops
  getCrops(): Observable<any[]> {
    return this.http.get<ApiResponse<any[]>>(`${this.baseUrl}/crops`).pipe(map(res => res.data));
  }

  deleteCrop(id: string): Observable<any> {
    return this.http.delete<ApiResponse<any>>(`${this.baseUrl}/crops/${id}`);
  }
}