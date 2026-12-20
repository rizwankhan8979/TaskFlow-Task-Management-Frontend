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

  /**
   * Naya user login ke baad apni profile details complete karta hai:
   * POST http://localhost:9090/user/add
   */
  completeProfile(data: ProfilePayload): Observable<string> {
    return this.http.post(`${this.apiUrl}/add`, data, { responseType: 'text' });
  }

  /**
   * Logged-in user apni khud ki profile update karta hai:
   * PUT http://localhost:9090/user/my-profile
   */
  updateMyProfile(data: ProfilePayload): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.apiUrl}/my-profile`, data);
  }

  /**
   * Admin sabhi users ki profile list dekhta hai:
   * GET http://localhost:9090/user/getAll
   */
  getAllUsers(): Observable<UserProfile[]> {
    return this.http.get<UserProfile[]>(`${this.apiUrl}/getAll`);
  }

  /**
   * Admin kisi bhi user ki profile ID ke through update karta hai:
   * PUT http://localhost:9090/user/update/{id}
   */
  updateUserById(id: number, data: ProfilePayload): Observable<UserProfile> {
    return this.http.put<UserProfile>(`${this.apiUrl}/update/${id}`, data);
  }

  /**
   * Admin kisi user ko ID se delete karta hai:
   * DELETE http://localhost:9090/user/delete/{id}
   */
  deleteUserById(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/delete/${id}`, { responseType: 'text' });
  }
}
