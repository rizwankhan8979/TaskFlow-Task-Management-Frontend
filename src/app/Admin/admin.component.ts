import { Component, OnInit, PLATFORM_ID, inject } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, UserProfile } from '../Services/auth.service';
import { ProfilePayload, UserService } from '../Services/user.service';
import {
  TaskItem,
  TaskPriority,
  TaskService,
  TaskStatus,
  TaskSummary
} from '../Services/task.service';
import { ProfileCardComponent } from '../Profile/profile-card.component';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ProfileCardComponent],
  templateUrl: './admin.component.html',
  styleUrl: './admin.component.css'
})
export class AdminComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly taskService = inject(TaskService);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);

  activeTab: 'TASKS' | 'ASSIGN' | 'USERS' | 'PROFILE' = 'TASKS';

  summary: TaskSummary = {
    totalTasks: 0,
    pendingCount: 0,
    inProgressCount: 0,
    doneCount: 0
  };

  users: UserProfile[] = [];
  tasks: TaskItem[] = [];

  // Assign Task Form state
  selectedAuthUserId: number | null = null;
  taskTitle = '';
  taskDescription = '';
  taskPriority: TaskPriority = 'MEDIUM';
  taskDueDate = '';
  isAssigning = false;

  // Task filters
  filterAuthUserId: number | '' = '';
  filterStatus: '' | TaskStatus = '';
  isLoadingTasks = false;
  updatingTaskId: number | null = null;

  // User Directory search & inline edit
  userSearch = '';
  isLoadingUsers = false;
  editingUserId: number | null = null;
  editUserForm: ProfilePayload = { name: '', email: '', address: '', age: null };

  errorMessage = '';
  successMessage = '';

  ngOnInit(): void {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    if (!this.authService.currentUser() && this.authService.isLoggedIn()) {
      this.authService.getProfile().subscribe();
    }

    this.loadAdminData();
  }

  switchTab(tab: 'TASKS' | 'ASSIGN' | 'USERS' | 'PROFILE'): void {
    this.activeTab = tab;
    this.errorMessage = '';
    this.successMessage = '';
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  loadAdminData(): void {
    this.loadSummary();
    this.loadUsers();
    this.loadAllTasks();
  }

  loadSummary(): void {
    this.taskService.getSummary().subscribe({
      next: (data) => (this.summary = data)
    });
  }

  loadUsers(): void {
    this.isLoadingUsers = true;
    this.userService.getAllUsers().subscribe({
      next: (list) => {
        this.users = list;
        this.isLoadingUsers = false;
      },
      error: (err) => {
        this.isLoadingUsers = false;
        this.errorMessage = this.authService.extractErrorMessage(
          err,
          'Unable to load users.'
        );
      }
    });
  }

  loadAllTasks(): void {
    this.isLoadingTasks = true;
    const userIdParam = this.filterAuthUserId ? Number(this.filterAuthUserId) : undefined;
    const statusParam = this.filterStatus ? this.filterStatus : undefined;

    this.taskService.getAllTasks(userIdParam, statusParam).subscribe({
      next: (list) => {
        this.tasks = list;
        this.isLoadingTasks = false;
      },
      error: (err) => {
        this.isLoadingTasks = false;
        this.errorMessage = this.authService.extractErrorMessage(
          err,
          'Unable to load organization tasks.'
        );
      }
    });
  }

  onAssignTask(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.selectedAuthUserId || !this.taskTitle.trim()) {
      this.errorMessage = 'Please select a team member and enter a task title.';
      return;
    }

    this.isAssigning = true;
    this.taskService
      .assignTask(Number(this.selectedAuthUserId), {
        title: this.taskTitle.trim(),
        description: this.taskDescription.trim(),
        priority: this.taskPriority,
        dueDate: this.taskDueDate
      })
      .subscribe({
        next: () => {
          this.isAssigning = false;
          this.successMessage = 'Task assigned successfully!';
          this.taskTitle = '';
          this.taskDescription = '';
          this.taskPriority = 'MEDIUM';
          this.taskDueDate = '';
          this.loadSummary();
          this.loadAllTasks();
        },
        error: (err) => {
          this.isAssigning = false;
          this.errorMessage = this.authService.extractErrorMessage(
            err,
            'Failed to assign task.'
          );
        }
      });
  }

  onTaskStatusChange(task: TaskItem, newStatus: TaskStatus): void {
    if (task.status === newStatus) {
      return;
    }

    this.updatingTaskId = task.id;
    this.taskService.updateTaskStatus(task.id, newStatus).subscribe({
      next: (updated) => {
        this.updatingTaskId = null;
        this.tasks = this.tasks.map((t) => (t.id === updated.id ? updated : t));
        this.loadSummary();
      },
      error: (err) => {
        this.updatingTaskId = null;
        this.errorMessage = this.authService.extractErrorMessage(
          err,
          'Could not update task status.'
        );
      }
    });
  }

  get filteredUsers(): UserProfile[] {
    const query = this.userSearch.trim().toLowerCase();
    if (!query) {
      return this.users;
    }
    return this.users.filter(
      (u) =>
        (u.name ?? '').toLowerCase().includes(query) ||
        (u.email ?? '').toLowerCase().includes(query) ||
        (u.username ?? '').toLowerCase().includes(query)
    );
  }

  get assignableUsers(): UserProfile[] {
    const current = this.authService.currentUser();
    return this.users.filter(
      (u) =>
        !!u.authUserId &&
        u.authUserId !== current?.authUserId &&
        u.username !== current?.username &&
        !(u.roles ?? []).includes('ROLE_ADMIN')
    );
  }

  getAssigneeName(task: TaskItem): string {
    if (task.assignedName && task.assignedName !== task.assignedUsername) {
      return task.assignedName;
    }
    const matched = this.users.find(
      (u) => u.authUserId === task.assignedUserId || u.username === task.assignedUsername
    );
    return matched?.name || task.assignedName || task.assignedUsername;
  }

  startEditUser(user: UserProfile): void {
    if (!user.id) {
      return;
    }
    this.editingUserId = user.id;
    this.editUserForm = {
      name: user.name ?? '',
      email: user.email ?? '',
      address: user.address ?? '',
      age: user.age
    };
  }

  cancelEditUser(): void {
    this.editingUserId = null;
  }

  saveUserEdit(userId: number): void {
    this.errorMessage = '';
    this.successMessage = '';
    this.userService.updateUserById(userId, this.editUserForm).subscribe({
      next: (updated) => {
        this.editingUserId = null;
        this.users = this.users.map((u) => (u.id === updated.id ? updated : u));
        this.successMessage = 'User record updated.';
      },
      error: (err) => {
        this.errorMessage = this.authService.extractErrorMessage(
          err,
          'Failed to update user.'
        );
      }
    });
  }

  deleteUser(user: UserProfile): void {
    if (!user.id) {
      return;
    }
    if (!confirm(`Delete profile for ${user.name || user.username}?`)) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.userService.deleteUserById(user.id).subscribe({
      next: () => {
        this.users = this.users.filter((u) => u.id !== user.id);
        this.successMessage = 'User deleted successfully.';
      },
      error: (err) => {
        this.errorMessage = this.authService.extractErrorMessage(
          err,
          'Failed to delete user.'
        );
      }
    });
  }
}
