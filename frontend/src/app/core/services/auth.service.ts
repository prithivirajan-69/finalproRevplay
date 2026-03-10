import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private baseUrl = `${environment.apiUrl}/auth`;

  constructor(private http: HttpClient) {}

  register(data: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/register`, data);
  }

  login(data: any): Observable<any> {
    return this.http.post(`${this.baseUrl}/login`, data);
  }

  saveSession(token: string, username?: string | null, refreshToken?: string | null): void {
    localStorage.setItem('token', token);
    if (refreshToken?.trim()) {
      localStorage.setItem('refreshToken', refreshToken.trim());
    }

    const resolvedUsername = username?.trim() || this.getUsernameFromToken(token);
    if (resolvedUsername) {
      localStorage.setItem('username', resolvedUsername);
    }
  }

  saveToken(token: string): void {
    this.saveSession(token);
  }

  saveArtistId(artistId: number | string): void {
    const normalized = String(artistId ?? '').trim();
    if (!normalized) {
      localStorage.removeItem('artistId');
      return;
    }
    localStorage.setItem('artistId', normalized);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  logout(): void {
    const refreshToken = localStorage.getItem('refreshToken');
    if (refreshToken) {
      this.http.post(`${this.baseUrl}/logout`, { refreshToken }).subscribe({
        next: () => {},
        error: () => {}
      });
    }
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('username');
    localStorage.removeItem('identifier');
    localStorage.removeItem('artistId');
  }

  isLoggedIn(): boolean {
    const token = this.getToken();
    if (!token) {
      return false;
    }

    const payload = this.getJwtPayload();
    if (!payload) {
      this.logout();
      return false;
    }

    if (typeof payload.exp === 'number') {
      const nowInSeconds = Math.floor(Date.now() / 1000);
      if (payload.exp <= nowInSeconds) {
        this.logout();
        return false;
      }
    }

    return true;
  }

  getUserRole(): string | null {
    const payload = this.getJwtPayload();
    return payload?.role ?? null;
  }

  getCurrentUserId(): number | null {
    const payload = this.getJwtPayload();
    const raw = payload?.userId ?? payload?.id ?? payload?.uid ?? null;
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      return raw;
    }
    if (typeof raw === 'string' && raw.trim() !== '') {
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
  }

  getCurrentEmail(): string {
    const payload = this.getJwtPayload();
    return (payload?.sub ?? payload?.email ?? '').toString().trim();
  }

  hasRole(expectedRole: string): boolean {
    return this.getUserRole() === expectedRole;
  }

  getDefaultRouteForCurrentRole(): string {
    const role = this.getUserRole();
    return role === 'ARTIST' ? '/artist/dashboard' : '/browse';
  }

  getCurrentUsername(): string {
    const fromStorage = localStorage.getItem('username')?.trim();
    if (fromStorage) {
      return fromStorage;
    }

    const token = this.getToken();
    const fromToken = token ? this.getUsernameFromToken(token) : '';
    if (fromToken) {
      localStorage.setItem('username', fromToken);
      return fromToken;
    }

    return '';
  }

  setCurrentUsername(username: string): void {
    const normalized = username?.trim();
    if (!normalized) {
      localStorage.removeItem('username');
      return;
    }
    localStorage.setItem('username', normalized);
  }

  private getJwtPayload(): any | null {
    const token = this.getToken();
    if (!token) {
      return null;
    }

    try {
      const payloadPart = token.split('.')[1];
      if (!payloadPart) {
        return null;
      }

      const normalized = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
      return JSON.parse(atob(padded));
    } catch {
      return null;
    }
  }

  private getUsernameFromToken(token: string): string {
    try {
      const payloadPart = token.split('.')[1];
      if (!payloadPart) {
        return '';
      }

      const normalized = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
      const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
      const payload = JSON.parse(atob(padded));
      return (payload?.sub ?? '').toString().trim();
    } catch {
      return '';
    }
  }
}
