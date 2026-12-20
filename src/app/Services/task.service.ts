import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';

export type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface TaskAssignPayload {
  title: string;
  description: string;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD
}

export interface TaskItem {
  id: number;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string | null;
  createdAt: string;
  assignedUserId: number;
  assignedUsername: string;
  assignedName?: string;
  assignedByUsername: string;
  assignedByName?: string;
}

export interface TaskSummary {
  totalTasks: number;
  pendingCount: number;
  inProgressCount: number;
  doneCount: number;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  // Spring Boot TaskController base URL
  private readonly apiUrl = 'http://localhost:9090/tasks';
  private readonly http = inject(HttpClient);

  /**
   * Logged-in user apne assigned tasks lata hai (optional status filter ke sath):
   * GET http://localhost:9090/tasks/my
   */
  getMyTasks(status?: TaskStatus): Observable<TaskItem[]> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<TaskItem[]>(`${this.apiUrl}/my`, { params });
  }

  /**
   * User ya Admin task ka status update karta hai:
   * PATCH http://localhost:9090/tasks/{id}/status
   */
  updateTaskStatus(taskId: number, status: TaskStatus): Observable<TaskItem> {
    return this.http.patch<TaskItem>(`${this.apiUrl}/${taskId}/status`, { status });
  }

  /**
   * Dashboard summary counts (User ke liye apne counts, Admin ke liye total counts):
   * GET http://localhost:9090/tasks/summary
   */
  getSummary(): Observable<TaskSummary> {
    return this.http.get<TaskSummary>(`${this.apiUrl}/summary`);
  }

  /**
   * Admin sabhi tasks dekhta hai (optional authUserId ya status filter):
   * GET http://localhost:9090/tasks/all
   */
  getAllTasks(userId?: number, status?: TaskStatus): Observable<TaskItem[]> {
    let params = new HttpParams();
    if (userId) {
      params = params.set('userId', userId);
    }
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<TaskItem[]>(`${this.apiUrl}/all`, { params });
  }

  /**
   * Admin kisi AuthUser (authUserId) ko naya task assign karta hai:
   * POST http://localhost:9090/tasks/assign/{userId}
   */
  assignTask(authUserId: number, payload: TaskAssignPayload): Observable<TaskItem> {
    return this.http.post<TaskItem>(`${this.apiUrl}/assign/${authUserId}`, payload);
  }
}
