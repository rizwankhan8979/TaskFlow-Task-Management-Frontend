import { Component, effect, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { AuthService } from '../Services/auth.service';
import { UserService } from '../Services/user.service';

@Component({
  selector: 'app-profile-card',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './profile-card.component.html',
  styleUrl: './profile-card.component.css'
})
export class ProfileCardComponent {
  readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);

  name = '';
  email = '';
  address = '';
  age: number | null = null;

  isEditing = false;
  isSaving = false;
  errorMessage = '';
  successMessage = '';

  constructor() {
    // Profile data aate hi form fields populate karo; agar profile incomplete hai to seedha form khol do
    effect(() => {
      const user = this.authService.currentUser();
      if (user) {
        this.name = user.name ?? '';
        this.email = user.email ?? '';
        this.address = user.address ?? '';
        this.age = user.age;
        if (!user.profileCompleted) {
          this.isEditing = true;
        }
      }
    });
  }

  startEdit(): void {
    const user = this.authService.currentUser();
    if (user) {
      this.name = user.name ?? '';
      this.email = user.email ?? '';
      this.address = user.address ?? '';
      this.age = user.age;
    }
    this.errorMessage = '';
    this.successMessage = '';
    this.isEditing = true;
  }

  cancelEdit(): void {
    this.isEditing = false;
    this.errorMessage = '';
  }

  onSaveProfile(): void {
    this.errorMessage = '';
    this.successMessage = '';

    const cleanName = this.name.trim();
    const cleanEmail = this.email.trim();
    const cleanAddress = this.address.trim();

    if (!cleanName || !cleanEmail || !cleanAddress || !this.age || this.age <= 0) {
      this.errorMessage = 'Please fill in valid Name, Email, Address, and Age.';
      return;
    }

    const payload = {
      name: cleanName,
      email: cleanEmail,
      address: cleanAddress,
      age: Number(this.age)
    };

    const isCompleted = this.authService.currentUser()?.profileCompleted ?? false;
    this.isSaving = true;

    const save$: Observable<unknown> = isCompleted
      ? this.userService.updateMyProfile(payload)
      : this.userService.completeProfile(payload);

    save$.subscribe({
      next: () => {
        // Save ke baad /auth/profile refresh karo taaki poori app me updated profile dikhe
        this.authService.getProfile().subscribe({
          next: () => {
            this.isSaving = false;
            this.isEditing = false;
            this.successMessage = isCompleted
              ? 'Profile updated successfully.'
              : 'Profile completed successfully!';
          },
          error: () => {
            this.isSaving = false;
            this.isEditing = false;
          }
        });
      },
      error: (err) => {
        this.isSaving = false;
        this.errorMessage = this.authService.extractErrorMessage(
          err,
          'Could not save profile details.'
        );
      }
    });
  }
}
