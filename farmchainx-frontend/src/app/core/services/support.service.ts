import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { ApiResponse } from './api.service';
import { environment } from '../../../environments/environment';

/* ================== MODELS ================== */

export interface TicketMessage {
  id: number;
  senderId: string;
  senderRole: string;
  message: string;
  isAdminResponse: boolean;
  visibleTo: 'ADMIN' | 'REPORTER' | 'REPORTED_AGAINST';
  createdAt: string;
}

export interface Ticket {
  id: number;
  ticketId: string;
  subject: string;
  description: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED';
  priority: string;
  issueType: string;
  reportedById: string;
  reportedByRole: string;
  reportedAgainstId?: string | null;
  reportedAgainstRole?: string | null;
  createdAt: string;
  messages?: TicketMessage[];
}

export interface SupportStats {
  totalTickets: number;
  openTickets: number;
  inProgressTickets: number;
  resolvedTickets: number;
  closedTickets: number;
}

/* ================== SERVICE ================== */

@Injectable({
  providedIn: 'root'
})
export class SupportService {

  private baseUrl = `${environment.apiUrl}/support`;

  constructor(private http: HttpClient) { }

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('authToken') || '';
     
    return new HttpHeaders({
      'Content-Type': 'application/json',
      Authorization: token ? `Bearer ${token}` : ''
    });
  }

  /* ---------- TICKETS ---------- */

  createTicket(ticketData: any): Observable<any> {
    return this.http.post<ApiResponse<any>>(
      `${this.baseUrl}/tickets`,
      ticketData,
      { headers: this.getHeaders() }
    ).pipe(map(res => res.data));
  }

  getAllTickets(): Observable<Ticket[]> {
    return this.http.get<ApiResponse<Ticket[]>>(
      `${this.baseUrl}/tickets`,
      { headers: this.getHeaders() }
    ).pipe(map(res => res.data));
  }

  getUserTickets(userId: string): Observable<Ticket[]> {
    const params = new HttpParams().set('userId', userId);
    return this.http.get<ApiResponse<Ticket[]>>(
      `${this.baseUrl}/tickets`,
      { headers: this.getHeaders(), params }
    ).pipe(map(res => res.data));
  }

  updateTicketStatus(ticketId: number, status: string): Observable<any> {
    return this.http.patch<ApiResponse<any>>(
      `${this.baseUrl}/tickets/${ticketId}/status`,
      { status },
      { headers: this.getHeaders() }
    ).pipe(map(res => res.data));
  }

  /* ---------- MESSAGES ---------- */

  getTicketMessages(ticketId: number): Observable<TicketMessage[]> {
    return this.http.get<ApiResponse<TicketMessage[]>>(
      `${this.baseUrl}/tickets/${ticketId}/messages`,
      { headers: this.getHeaders() }
    ).pipe(map(res => res.data));
  }

  addMessageToTicket(ticketId: number, payload: any): Observable<any> {
    return this.http.post<ApiResponse<any>>(
      `${this.baseUrl}/tickets/${ticketId}/messages`,
      payload,
      { headers: this.getHeaders() }
    ).pipe(map(res => res.data));
  }

  /* ---------- STATS ---------- */

  getSupportStats(): Observable<SupportStats> {
    return this.http.get<ApiResponse<SupportStats>>(
      `${this.baseUrl}/stats`,
      { headers: this.getHeaders() }
    ).pipe(map(res => res.data));
  }
}
