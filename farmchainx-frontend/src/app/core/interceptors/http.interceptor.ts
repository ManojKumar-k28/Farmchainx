import { Injectable } from '@angular/core';
import {
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpInterceptor,
  HttpErrorResponse,
  HttpResponse
} from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

@Injectable()
export class HttpConfigInterceptor implements HttpInterceptor {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  intercept(request: HttpRequest<unknown>, next: HttpHandler): Observable<HttpEvent<unknown>> {
    const token = this.authService.getToken();

    // Build headers dynamically
    let headers: { [key: string]: string } = {
      'Content-Type': 'application/json'
    };

    if (token) {
      console.log('[Interceptor] Adding Bearer token to request');
      headers['Authorization'] = `Bearer ${token}`;
    } else {
      console.log('[Interceptor] No token found - request will be sent without authorization');
    }

    // Clone request with merged headers
    const clonedRequest = request.clone({ setHeaders: headers });

    // Log request for debugging
    console.log(`[HTTP] ${request.method} ${request.url}`);
    if (token) {
      console.log(`[HTTP] Authorization: Bearer ${token.substring(0, 20)}...`);
    }

    return next.handle(clonedRequest).pipe(
      tap(event => {
        if (event instanceof HttpResponse) {
          console.log(`[HTTP] ✓ Response received for ${request.url} (Status: ${event.status})`);
        }
      }),
      catchError((error: HttpErrorResponse) => {
        console.error(`[HTTP ERROR] ${request.method} ${request.url} - Status: ${error.status}`);

        if (error.status === 0) {
          console.error('❌ Connection error - Backend server may be down or unreachable');
          console.error('   Check if backend is running on http://localhost:8080');
        } else if (error.status === 401) {
          console.warn('⚠️  Unauthorized access (401) - Invalid or expired token');
          console.warn('   Logging out user and redirecting to login');
          this.authService.logout();
          this.router.navigate(['/login']);
        } else if (error.status === 403) {
          console.error('🔒 Access Forbidden (403) - User does not have permission');
        } else if (error.status === 404) {
          console.error('❓ Resource not found (404) - Endpoint may not exist on backend');
        } else if (error.status === 500) {
          console.error('💥 Server Error (500) - Internal Server Error on backend');
        } else if (error.status >= 500) {
          console.error(`💥 Server Error (${error.status}) - Backend error`);
        }

        if (error.error) {
          console.error('   Error details:', error.error);
        }

        return throwError(() => error);
      })
    );
  }
}