import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable, throwError } from 'rxjs';
import { AuthSessionService } from './auth-session.service';
import { environment } from 'src/environments/environment';

export interface ListeningHistoryItem {
  historyId: number;
  userId: number;
  songId: number;
  songTitle: string;
  artistName?: string;
  songUrl: string;
  playedAt: string;
  listenedDuration?: number | null;
}

@Injectable({
  providedIn: 'root'
})
export class ListeningHistoryService {
  private readonly baseUrl = environment.apiUrl;

  constructor(
    private http: HttpClient,
    private authSessionService: AuthSessionService
  ) {}

  recordPlay(songId: number): Observable<{ success: boolean; message: string }> {
    const userId = this.authSessionService.getCurrentUserId();
    if (userId === null) {
      return throwError(() => new Error('User not logged in'));
    }

    return this.http.post<{ success: boolean; message: string }>(`${this.baseUrl}/player/play`, {
      songId
    });
  }

  getRecentHistory(limit = 50): Observable<ListeningHistoryItem[]> {
    const userId = this.authSessionService.getCurrentUserId();
    if (userId === null) {
      return throwError(() => new Error('User not logged in'));
    }

    const size = Math.min(Math.max(limit, 1), 50);
    return this.http.get<any>(`${this.baseUrl}/history/recent?page=0&size=${size}`).pipe(
      map((response) =>
        (response?.content ?? []).map((item: any) => ({
          historyId: Number(item?.id ?? 0),
          userId,
          songId: Number(item?.songId ?? 0),
          songTitle: item?.songTitle ?? '',
          artistName: item?.artistName ?? '',
          songUrl: '',
          playedAt: item?.playedAt ?? '',
          listenedDuration: item?.listenedDuration ?? null,
        }))
      )
    );
  }

  clearHistory(): Observable<{ success: boolean; message: string }> {
    const userId = this.authSessionService.getCurrentUserId();
    if (userId === null) {
      return throwError(() => new Error('User not logged in'));
    }

    return this.http.delete<{ success: boolean; message: string }>(`${this.baseUrl}/history`);
  }
}
