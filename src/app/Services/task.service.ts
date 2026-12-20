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

  getMyTasks(status?: TaskStatus): Observable<TaskItem[]> {
    let params = new HttpParams();
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<TaskItem[]>(`${this.apiUrl}/my`, { params });
  }

  updateTaskStatus(taskId: number, status: TaskStatus): Observable<TaskItem> {
    return this.http.patch<TaskItem>(`${this.apiUrl}/${taskId}/status`, { status });
  }


  getSummary(): Observable<TaskSummary> {
    return this.http.get<TaskSummary>(`${this.apiUrl}/summary`);
  }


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

  assignTask(authUserId: number, payload: TaskAssignPayload): Observable<TaskItem> {
    return this.http.post<TaskItem>(`${this.apiUrl}/assign/${authUserId}`, payload);
  }
}
