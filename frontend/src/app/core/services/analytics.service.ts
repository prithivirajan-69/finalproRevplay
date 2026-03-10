import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { catchError, map, Observable, of } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface Overview {
  totalSongs: number;
  totalPlays: number;
  totalFavorites: number;
}

export interface SongAnalytics {
  id: number;
  title: string;
  playCount: number;
  favoriteCount: number;
}

export interface TrendResponse {
  label: string;
  count: number;
}

export interface TopListener {
  listenerName: string;
  listenCount: number;
}

@Injectable({
  providedIn: 'root'
})
export class AnalyticsService {

  private baseUrl = `${environment.apiUrl}/analytics/artist`;

  constructor(private http: HttpClient) {}

  getOverview(artistId: number): Observable<Overview> {
    return this.http.get<any>(`${this.baseUrl}/${artistId}/overview`).pipe(
      map((overview) => ({
        totalSongs: Number(overview?.totalSongs ?? 0),
        totalPlays: Number(overview?.totalPlays ?? 0),
        totalFavorites: Number(overview?.uniqueListeners ?? 0),
      })),
      catchError(() => of({ totalSongs: 0, totalPlays: 0, totalFavorites: 0 }))
    );
  }

  getSongs(artistId: number): Observable<SongAnalytics[]> {
    return this.http.get<any[]>(`${this.baseUrl}/${artistId}/songs`).pipe(
      map((songs) =>
        (songs ?? []).map((song) => ({
          id: Number(song?.songId ?? 0),
          title: song?.title ?? '',
          playCount: Number(song?.playCount ?? 0),
          favoriteCount: Number(song?.uniqueListeners ?? 0),
        }))
      ),
      catchError(() => of([]))
    );
  }

  getTopSongs(artistId: number): Observable<SongAnalytics[]> {
    return this.http.get<any>(`${this.baseUrl}/${artistId}/top`).pipe(
      map((response) =>
        (response?.songs ?? []).map((song: any) => ({
          id: Number(song?.songId ?? 0),
          title: song?.title ?? '',
          playCount: Number(song?.playCount ?? 0),
          favoriteCount: Number(song?.uniqueListeners ?? 0),
        }))
      ),
      catchError(() => of([]))
    );
  }

  getTrends(
    artistId: number,
    type: 'daily' | 'weekly' | 'monthly' = 'monthly'
  ): Observable<TrendResponse[]> {
    const now = new Date();
    const start = new Date(now);
    if (type === 'daily') {
      start.setDate(now.getDate() - 1);
    } else if (type === 'weekly') {
      start.setDate(now.getDate() - 7);
    } else {
      start.setMonth(now.getMonth() - 1);
    }
    const startDate = start.toISOString().slice(0, 10);
    const endDate = now.toISOString().slice(0, 10);

    return this.http.get<any>(
      `${this.baseUrl}/${artistId}/trends?startDate=${startDate}&endDate=${endDate}`
    ).pipe(
      map((response) =>
        (response?.trends ?? []).map((trend: any) => ({
          label: (trend?.date ?? '').toString(),
          count: Number(trend?.playCount ?? 0),
        }))
      ),
      catchError(() => of([]))
    );
  }

  getTopListeners(artistId: number): Observable<TopListener[]> {
    return this.http.get<TopListener[]>(
      `${this.baseUrl}/${artistId}/listeners`
    ).pipe(
      map((listeners: any[]) =>
        (listeners ?? []).map((listener) => ({
          listenerName: listener?.username ?? '',
          listenCount: Number(listener?.playCount ?? 0),
        }))
      ),
      catchError(() => of([]))
    );
  }
}
