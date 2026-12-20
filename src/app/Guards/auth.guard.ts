import { PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, map, of } from 'rxjs';
import { AuthService } from '../Services/auth.service';

export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);

  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  if (!authService.isLoggedIn()) {
    return router.createUrlTree(['/login']);
  }

  // Page refresh par profile restore ho kar Member /dashboard par aur Admin /admin par jayega
  return authService.ensureProfileLoaded().pipe(
    map((profile) => {
      if (!profile) {
        return router.createUrlTree(['/login']);
      }
      return profile.roles.includes('ROLE_ADMIN')
        ? router.createUrlTree(['/admin'])
        : true;
    }),
    catchError(() => of(true))
  );
};

export const adminGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);

  if (!isPlatformBrowser(platformId)) {
    return true;
  }

  if (!authService.isLoggedIn()) {
    return router.createUrlTree(['/login']);
  }

  return authService.ensureProfileLoaded().pipe(
    map((profile) => {
      if (!profile) {
        return router.createUrlTree(['/login']);
      }
      return profile.roles.includes('ROLE_ADMIN')
        ? true
        : router.createUrlTree(['/dashboard']);
    }),
    catchError(() => of(router.createUrlTree(['/dashboard'])))
  );
};
