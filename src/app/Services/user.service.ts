import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { UserProfile } from './auth.service';

export interface ProfilePayload {
  name: string;
  email: string;
  address: string;
  age: number | null;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  // Spring Boot UserController base URL
  private readonly apiUrl = 'http://localhost:9090/user';
  private readonly http = inject(HttpClient);

  completeProfile(data: ProfilePayload): Observable<string> {
    return this.http.post(`${this.apiUrl}/add`, data, { responseType: 'text' });
  }

  updateMyProfile(data: ProfilePayload): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.apiUrl}/my-profile`, data);
  }


  getAllUsers(): Observable<UserProfile[]> {
    return this.http.get<UserProfile[]>(`${this.apiUrl}/getAll`);
  }

  updateUserById(id: number, data: ProfilePayload): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.apiUrl}/update/${id}`, data);
  }


  deleteUserById(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/delete/${id}`, { responseType: 'text' });
  }
}
