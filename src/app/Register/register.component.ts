import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { AuthService } from '../Services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.component.html',
  styleUrl: './register.component.css'
})
export class RegisterComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  username = '';
  password = '';
  confirmPassword = '';
  showPassword = false;
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  togglePassword(): void {
    this.showPassword = !this.showPassword;
  }

  /**
   * Sign Up submit hone par backend ke saath API call hoti hai:
   * POST http://localhost:9090/auth/register ({ username, password })
   */
  onSubmit(): void {
    this.errorMessage = '';
    this.successMessage = '';

    const cleanUsername = this.username.trim();
    if (!cleanUsername || !this.password.trim()) {
      this.errorMessage = 'Please enter username and password.';
      return;
    }

    if (this.password !== this.confirmPassword) {
      this.errorMessage = 'Password and Confirm Password do not match.';
      return;
    }

    this.isLoading = true;

    this.authService
      .registerUser({
        username: cleanUsername,
        password: this.password
      })
      .pipe(
        // Register ke baad automatic login karke JWT + Profile fetch karte hain taaki user ko dobara login na karna pade
        switchMap(() =>
          this.authService.login({
            username: cleanUsername,
            password: this.password
          })
        ),
        switchMap(() => this.authService.getProfile())
      )
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.successMessage = 'Account created! Opening your profile...';
          this.router.navigate(['/dashboard']);
        },
        error: (err) => {
          this.isLoading = false;
          this.errorMessage = this.authService.extractErrorMessage(
            err,
            'Registration failed. Please check your details and try again.'
          );
        }
      });
  }
}
