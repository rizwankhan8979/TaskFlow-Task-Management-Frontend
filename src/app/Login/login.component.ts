import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { AuthService } from '../Services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css'
})
export class LoginComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  username = '';
  password = '';
  showPassword = false;
  isLoading = false;
  errorMessage = '';

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  /**
   * Form submit hone par yahan se backend API call hoti hai:
   * Step 1: authService.login() -> POST http://localhost:9090/auth/login (JWT token save hota hai)
   * Step 2: authService.getProfile() -> GET http://localhost:9090/auth/profile (role & profile status aata hai)
   */
  onSubmit(): void {
    if (!this.username.trim() || !this.password.trim()) {
      this.errorMessage = 'Please enter both username and password.';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';

    this.authService
      .login({ username: this.username.trim(), password: this.password })
      .pipe(switchMap(() => this.authService.getProfile()))
      .subscribe({
        next: (profile) => {
          this.isLoading = false;
          // Role ke hisaab se login ke baad direct dashboard khulta hai:
          // - ROLE_ADMIN -> Admin Control Panel (/admin)
          // - ROLE_USER  -> User Workspace (/dashboard) jahan profile complete/edit & tasks milenge
          if (profile.roles.includes('ROLE_ADMIN')) {
            this.router.navigate(['/admin']);
          } else {
            this.router.navigate(['/dashboard']);
          }
        },
        error: (err) => {
          this.isLoading = false;
          this.errorMessage = this.authService.extractErrorMessage(
            err,
            'Invalid username or password.'
          );
        }
      });
  }
}
