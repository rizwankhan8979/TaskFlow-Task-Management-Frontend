import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpInterceptorFn } from '@angular/common/http';
import { AUTH_TOKEN_KEY } from '../Services/auth.service';

/**
 * JWT HTTP INTERCEPTOR:
 * Jab bhi Angular se koi API call jayegi (jaise GET /auth/profile, GET /tasks/my),
 * yeh interceptor direct localStorage se token padh kar Authorization header lagata hai
 * (AuthService inject nahi karta taaki circular dependency NG0200 na ho).
 */
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const platformId = inject(PLATFORM_ID);
  const token = isPlatformBrowser(platformId)
    ? localStorage.getItem(AUTH_TOKEN_KEY)
    : null;

  const isPublicAuthRequest =
    req.url.includes('/auth/login') ||
    req.url.includes('/auth/register');

  if (token && !isPublicAuthRequest) {
    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
    return next(authReq);
  }

  return next(req);
};
