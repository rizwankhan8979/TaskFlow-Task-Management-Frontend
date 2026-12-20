import { Component, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../Services/auth.service';
import { TaskItem, TaskService, TaskStatus, TaskSummary } from '../Services/task.service';
import { ProfileCardComponent } from '../Profile/profile-card.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ProfileCardComponent],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly taskService = inject(TaskService);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  activeView: 'TASKS' | 'PROFILE' = 'TASKS';

  tasks: TaskItem[] = [];
  summary: TaskSummary = {
    totalTasks: 0,
    pendingCount: 0,
    inProgressCount: 0,
    doneCount: 0
  };

  isLoadingTasks = false;
  updatingTaskId: number | null = null;
  errorMessage = '';

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    this.authService.ensureProfileLoaded().subscribe({
      next: (profile) => {
        // Naye user ki profile incomplete ho to seedha My Profile (Complete Profile) section khulega
        if (profile && !profile.profileCompleted) {
          this.activeView = 'PROFILE';
        }
      },
      error: () => {}
    });

    this.loadWorkspaceData();
  }

  switchView(view: 'TASKS' | 'PROFILE'): void {
    this.activeView = view;
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  loadWorkspaceData(): void {
    this.loadTasks();
  }

  private updatePersonalSummary(): void {
    this.summary = {
      totalTasks: this.tasks.length,
      pendingCount: this.tasks.filter((t) => t.status === 'PENDING').length,
      inProgressCount: this.tasks.filter((t) => t.status === 'IN_PROGRESS').length,
      doneCount: this.tasks.filter((t) => t.status === 'DONE').length
    };
  }

  loadTasks(): void {
    this.isLoadingTasks = true;
    this.errorMessage = '';

    this.taskService.getMyTasks().subscribe({
      next: (list) => {
        this.tasks = list;
        this.updatePersonalSummary();
        this.isLoadingTasks = false;
      },
      error: (err) => {
        this.isLoadingTasks = false;
        this.errorMessage = this.authService.extractErrorMessage(
          err,
          'Unable to load your assigned tasks.'
        );
      }
    });
  }

  get completionPercent(): number {
    if (!this.summary.totalTasks) {
      return 0;
    }
    // DONE = 100%, IN_PROGRESS = 50% weightage taaki In Progress par bhi bar aage badhe
    const weighted = this.summary.doneCount + this.summary.inProgressCount * 0.5;
    return Math.round((weighted / this.summary.totalTasks) * 100);
  }

  onStatusChange(task: TaskItem, newStatus: TaskStatus): void {
    if (task.status === newStatus) {
      return;
    }

    this.updatingTaskId = task.id;
    this.errorMessage = '';

    this.taskService.updateTaskStatus(task.id, newStatus).subscribe({
      next: (updated) => {
        this.updatingTaskId = null;
        this.tasks = this.tasks.map((t) => (t.id === updated.id ? updated : t));
        this.updatePersonalSummary();
      },
      error: (err) => {
        this.updatingTaskId = null;
        this.errorMessage = this.authService.extractErrorMessage(
          err,
          'Failed to update task status.'
        );
      }
    });
  }
}
