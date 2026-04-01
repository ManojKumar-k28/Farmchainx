import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AuthService } from './auth.service';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';

describe('AuthService', () => {
    let service: AuthService;
    let httpClientMock: any;
    let routerMock: any;

    beforeEach(() => {
        vi.stubGlobal('localStorage', {
            getItem: vi.fn(),
            setItem: vi.fn(),
            removeItem: vi.fn(),
            clear: vi.fn(),
        });

        httpClientMock = {
            get: vi.fn(),
            post: vi.fn(),
            put: vi.fn()
        };
        routerMock = {
            navigate: vi.fn()
        };

        service = new AuthService(httpClientMock as unknown as HttpClient, routerMock as unknown as Router);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    it('should login and set user data', async () => {
        const mockUser = { id: 'FARM-123', name: 'John Farmer' };
        const mockAuthData = { user: mockUser, token: 'fake-jwt-token' };
        httpClientMock.post.mockReturnValue(of({ success: true, data: mockAuthData }));

        const result = await service.login('john@example.com', 'password123');

        expect(result).toEqual(mockUser);
        expect(service.userValue).toEqual(mockUser);
        expect(localStorage.setItem).toHaveBeenCalledWith('user', JSON.stringify(mockUser));
        expect(localStorage.setItem).toHaveBeenCalledWith('authToken', 'fake-jwt-token');
    });

    it('should clear storage and redirect on logout', () => {
        service.logout();

        expect(localStorage.removeItem).toHaveBeenCalledWith('user');
        expect(localStorage.removeItem).toHaveBeenCalledWith('authToken');
        expect(service.userValue).toBeNull();
        expect(routerMock.navigate).toHaveBeenCalledWith(['/login']);
    });

    it('should handle login failure', async () => {
        httpClientMock.post.mockReturnValue(of({ success: false, message: 'Invalid credentials' }));

        await expect(service.login('test', 'test')).rejects.toThrow('Invalid credentials');
    });
});
