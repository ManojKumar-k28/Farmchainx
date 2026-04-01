import { Injectable } from '@angular/core';
import { BehaviorSubject, firstValueFrom, map } from 'rxjs';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ApiResponse } from './api.service';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {

  private readonly AUTH_API = `${environment.apiUrl}/auth`;

  /* ---------------- STATE ---------------- */

  private userSubject = new BehaviorSubject<any>(null);
  user$ = this.userSubject.asObservable();

  private loadingSubject = new BehaviorSubject<boolean>(true);
  loading$ = this.loadingSubject.asObservable();

  private readonly TOKEN_KEY = 'authToken';

  constructor(
    private http: HttpClient,
    private router: Router
  ) {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      this.userSubject.next(JSON.parse(storedUser));
    }
    this.loadingSubject.next(false);
  }

  /* ---------------- GETTERS ---------------- */

  get user() {
    return this.userSubject.value;
  }

  get userValue() {
    return this.userSubject.value;
  }

  get currentUserId() {
    return this.userValue?.id || this.userValue?.userId || localStorage.getItem('userId');
  }

  getUser() {
    return this.userSubject.value;
  }

  get loading() {
    return this.loadingSubject.value;
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  /* ---------------- MUTATORS ---------------- */

  setUser(user: any, token?: string) {
    this.userSubject.next(user);
    localStorage.setItem('user', JSON.stringify(user));
    if (token) {
      localStorage.setItem(this.TOKEN_KEY, token);
    }
  }

  /* ---------------- AUTH ---------------- */

  async login(identifier: string, password: string): Promise<any> {
    this.loadingSubject.next(true);

    try {
      const res = await firstValueFrom(
        this.http.post<ApiResponse<any>>(`${this.AUTH_API}/login`, {
          identifier,
          password
        })
      );

      if (res.success) {
        const authData = res.data;
        const user = authData.user;
        const token = authData.token;
        this.setUser(user, token);
        return user;
      } else {
        throw new Error(res.message);
      }

    } finally {
      this.loadingSubject.next(false);
    }
  }

  async sendOtp(identifier: string): Promise<void> {
    const res = await firstValueFrom(
      this.http.post<ApiResponse<string>>(`${this.AUTH_API}/otp/send`, { identifier })
    );
    if (!res.success) throw new Error(res.message);
  }

  async verifyOtp(identifier: string, otp: string): Promise<any> {
    this.loadingSubject.next(true);

    try {
      const res = await firstValueFrom(
        this.http.post<ApiResponse<any>>(`${this.AUTH_API}/otp/verify`, {
          identifier,
          otp
        })
      );

      if (res.success) {
        const authData = res.data;
        const user = authData.user;
        const token = authData.token;
        this.setUser(user, token);
        return user;
      } else {
        throw new Error(res.message);
      }

    } finally {
      this.loadingSubject.next(false);
    }
  }

  async register(data: any): Promise<any> {
    this.loadingSubject.next(true);

    try {
      const res = await firstValueFrom(
        this.http.post<ApiResponse<any>>(`${this.AUTH_API}/register`, data)
      );
      if (res.success) return res.data;
      throw new Error(res.message);
    } finally {
      this.loadingSubject.next(false);
    }
  }

  logout() {
    localStorage.removeItem('user');
    localStorage.removeItem('admin');
    localStorage.removeItem(this.TOKEN_KEY);
    this.userSubject.next(null);
    this.router.navigate(['/login']);
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  async checkEmail(email: string): Promise<boolean> {
    const res = await firstValueFrom(
      this.http.get<ApiResponse<boolean>>(`${this.AUTH_API}/check-email`, {
        params: { email }
      })
    );
    return res.data;
  }

  async checkPhone(phone: string): Promise<boolean> {
    const res = await firstValueFrom(
      this.http.get<ApiResponse<boolean>>(`${this.AUTH_API}/check-phone`, {
        params: { phone }
      })
    );
    return res.data;
  }

  async forgotPassword(email: string): Promise<void> {
    const res = await firstValueFrom(
      this.http.post<ApiResponse<string>>(`${this.AUTH_API}/forgot-password`, { email })
    );
    if (!res.success) throw new Error(res.message);
  }

  async resetPassword(token: string, newPassword: string): Promise<void> {
    const res = await firstValueFrom(
      this.http.post<ApiResponse<string>>(`${this.AUTH_API}/reset-password`, { token, newPassword })
    );
    if (!res.success) throw new Error(res.message);
  }

  /* ---------------- PROFILE ---------------- */

  async updateProfile(id: string, userData: any): Promise<any> {
    this.loadingSubject.next(true);
    try {
      const res = await firstValueFrom(
        this.http.put<ApiResponse<any>>(`${environment.apiUrl}/users/${id}`, userData)
      );
      if (res.success) {
        // Update local state and storage
        const currentUser = this.userValue;
        const updatedUser = { ...currentUser, ...res.data };
        this.setUser(updatedUser);
        return updatedUser;
      }
      throw new Error(res.message);
    } finally {
      this.loadingSubject.next(false);
    }
  }

  async refreshUser(): Promise<any> {
    const id = this.currentUserId;
    if (!id) return;
    try {
      const res = await firstValueFrom(
        this.http.get<ApiResponse<any>>(`${environment.apiUrl}/users/${id}?t=${new Date().getTime()}`)
      );
      if (res?.success) {
        this.setUser(res.data);
        return res.data;
      }
    } catch (err) {
      console.error('Error refreshing user:', err);
    }
  }
}