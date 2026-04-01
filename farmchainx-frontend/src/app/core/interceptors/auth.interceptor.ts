import { HttpInterceptorFn, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { catchError, tap, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
    const authService = inject(AuthService);
    const router = inject(Router);
    const token = authService.getToken();

    let clonedRequest = req;

    if (token) {
        console.log(`[HTTP Interceptor] Adding Token to ${req.url}`);
        clonedRequest = req.clone({
            setHeaders: {
                Authorization: `Bearer ${token}`
            }
        });
    }

    return next(clonedRequest).pipe(
        tap(event => {
            if (event instanceof HttpResponse) {
                console.log(`[HTTP] ✓ Response from ${req.url} (Status: ${event.status})`);
            }
        }),
        catchError((error: HttpErrorResponse) => {
            console.error(`[HTTP ERROR] ${req.method} ${req.url} - Status: ${error.status}`);

            if (error.status === 401) {
                console.warn('⚠️ Unauthorized (401) - Logging out');
                authService.logout();
                router.navigate(['/login']);
            } else if (error.status === 403) {
                console.error('🔒 Forbidden (403)');
            }

            return throwError(() => error);
        })
    );
};
