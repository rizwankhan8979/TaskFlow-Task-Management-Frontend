import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, of, tap, throwError } from 'rxjs';

export const AUTH_TOKEN_KEY = 'taskflow_jwt_token';

// Backend Login request body (matches Spring Boot LoginReq.java)
export interface LoginRequest {
  username: string;
  password: string;
}

// Backend User Signup request body (matches Spring Boot RegisterReqDto.java)
export interface RegisterRequest {
  username: string;
  password: string;
}

// Backend Profile response body (matches Spring Boot ResponseUser.java)
export interface UserProfile {
  id: number | null;
  authUserId: number;
  username: string;
  roles: string[];
  profileCompleted: boolean;
  name: string | null;
  email: string | null;
  address: string | null;
  age: number | null;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  // Spring Boot AuthController base URL (server.port=9090 in application.properties)
  private readonly apiUrl = 'http://localhost:9090/auth';
  private readonly tokenKey = AUTH_TOKEN_KEY;

  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);

  // Reactive signal: poori app (jaise Navbar) turant update ho jati hai jab user login/logout kare
  readonly currentUser = signal<UserProfile | null>(null);

  /**
   * 1. LOGIN API CONNECTION:
   *    URL: POST http://localhost:9090/auth/login
   *    Body: { username, password }
   *    Backend string return karta hai: "Login Successfully Your Generated Token is <jwt>"
   *    Isliye responseType: 'text' use kiya hai aur response se JWT extract karke save kiya hai.
   */
  login(credentials: LoginRequest): Observable<string> {
    return this.http
      .post(`${this.apiUrl}/login`, credentials, { responseType: 'text' })
      .pipe(
        tap((responseText) => {
          const token = this.extractToken(responseText);
          if (token) {
            this.saveToken(token);
          }
        })
      );
  }

  /**
   * 2. PROFILE API CONNECTION:
   *    URL: GET http://localhost:9090/auth/profile
   *    JwtInterceptor automatically "Authorization: Bearer <token>" header lagata hai.
   *    Isse hume logged-in user ka role (ROLE_USER / ROLE_ADMIN) aur profileCompleted milta hai.
   */
  getProfile(): Observable<UserProfile> {
    return this.http.get<UserProfile>(`${this.apiUrl}/profile`).pipe(
      tap((profile) => this.currentUser.set(profile))
    );
  }

  /**
   * Page refresh par stored JWT token se session restore karta hai.
   * Sirf 401/403 (expired/invalid token) par hi token clear hota hai; network hiccup par nahi.
   */
  ensureProfileLoaded(): Observable<UserProfile | null> {
    if (this.currentUser()) {
      return of(this.currentUser());
    }
    if (!this.isBrowser() || !this.getToken()) {
      return of(null);
    }
    return this.getProfile().pipe(
      catchError((err: { status?: number }) => {
        if (err.status === 401 || err.status === 403) {
          this.logout();
          return of(null);
        }
        return throwError(() => err);
      })
    );
  }

  /**
   * 3. SIGN UP (USER) API CONNECTION:
   *    URL: POST http://localhost:9090/auth/register
   *    Body: { username, password }
   *    Backend text return karta hai: "User Registerd Successfully."
   */
  registerUser(data: RegisterRequest): Observable<string> {
    return this.http.post(`${this.apiUrl}/register`, data, { responseType: 'text' });
  }

  /**
   * Shared error parser: Spring Boot GlobalExceptionHandler ke JSON/text error se message nikalta hai.
   */
  extractErrorMessage(err: { status?: number; error?: unknown }, fallback: string): string {
    if (err.status === 0) {
      return 'Unable to reach server. Make sure Spring Boot backend is running on port 9090.';
    }

    if (typeof err.error === 'string') {
      try {
        const parsed = JSON.parse(err.error) as { message?: string };
        if (parsed.message) {
          return parsed.message;
        }
      } catch {
        if (err.error.trim()) {
          return err.error;
        }
      }
    } else if (err.error && typeof err.error === 'object' && 'message' in err.error) {
      return String((err.error as { message: unknown }).message);
    }

    return fallback;
  }

  logout(): void {
    this.clearToken();
    this.currentUser.set(null);
  }

  getToken(): string | null {
    if (!this.isBrowser()) {
      return null;
    }
    return localStorage.getItem(this.tokenKey);
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  hasRole(role: string): boolean {
    return this.currentUser()?.roles?.includes(role) ?? false;
  }

  getInitials(user: UserProfile | null): string {
    if (!user) {
      return 'U';
    }
    const source = (user.name || user.username || 'U').trim();
    const parts = source.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return source.slice(0, 2).toUpperCase();
  }

  getRoleLabel(roles?: string[]): string {
    if (!roles || roles.length === 0) {
      return 'Team Member';
    }
    return roles.includes('ROLE_ADMIN') ? 'Administrator' : 'Team Member';
  }

  private extractToken(responseText: string): string {
    const marker = 'Token is ';
    const idx = responseText.lastIndexOf(marker);
    if (idx !== -1) {
      return responseText.substring(idx + marker.length).trim();
    }
    return responseText.trim();
  }

  private saveToken(token: string): void {
    if (this.isBrowser()) {
      localStorage.setItem(this.tokenKey, token);
    }
  }

  private clearToken(): void {
    if (this.isBrowser()) {
      localStorage.removeItem(this.tokenKey);
    }
  }

  private isBrowser(): boolean {
    return isPlatformBrowser(this.platformId);
  }
}
