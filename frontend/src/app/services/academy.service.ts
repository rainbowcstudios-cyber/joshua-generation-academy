import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
export interface DiscipleshipApplication {
  fullName: string;
  phone: string;
  email?: string;
  city: string;
  churchName: string;
  pastorName?: string;
  mode: string;
  motivation: string;
}

export interface LiveSessionRecord {
  _id?: string;
  sessionKey: string;
  title: string;
  instructor: string;
  schedule: string;
  status: 'Live Now' | 'Live Soon' | 'Upcoming' | string;
  joinUrl: string;
  platform: string;
  notes: string;
}

@Injectable({
  providedIn: 'root'
})
export class AcademyService {
  private http = inject(HttpClient);
  private apiUrl = API_BASE_URL;
  // Applications
  submitApplication(data: DiscipleshipApplication): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/applications`, data);
  }

  getApplications(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/applications`);
  }

  deleteApplication(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/applications/${id}`);
  }

  // Prayers
  submitPrayer(data: { name: string; phone?: string; request: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/prayers`, data);
  }

  getPrayers(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/prayers`);
  }

  markPrayerAsPrayed(id: string): Observable<any> {
    return this.http.patch<any>(`${this.apiUrl}/prayers/${id}/pray`, {});
  }

  // Auth
  loginUser(data: { emailOrPhone: string; password: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/auth/login`, data);
  }

  registerUser(data: {
    fullName: string;
    phone: string;
    email: string;
    password: string;
  }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/auth/register`, data);
  }

  // Live Sessions (MongoDB)
  getLiveSessions(): Observable<LiveSessionRecord[]> {
    return this.http.get<LiveSessionRecord[]>(`${this.apiUrl}/live-sessions`);
  }

  updateLiveSession(
    sessionKey: string,
    payload: Partial<LiveSessionRecord>
  ): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/live-sessions/${sessionKey}`, payload);
  }

  createLiveSession(payload: Omit<LiveSessionRecord, '_id' | 'sessionKey'> & { sessionKey?: string }): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/live-sessions`, payload);
  }

  deleteLiveSession(sessionKey: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/live-sessions/${sessionKey}`);
  }
}