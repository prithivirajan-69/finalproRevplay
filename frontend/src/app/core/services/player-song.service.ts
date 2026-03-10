import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface Song {
  id: number;
  title: string;
  url: string;
}

interface PublicSongResponse {
  id: number;
  title: string;
  fileUrl?: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class SongService {
  private readonly baseUrl = `${environment.apiUrl}/catalog`;
  private readonly apiOrigin = environment.apiUrl.replace(/\/api\/?$/, '');

  constructor(private http: HttpClient) {}

  getAllSongs(): Observable<Song[]> {
    return this.http.get<any>(`${this.baseUrl}/songs?page=0&size=100`).pipe(
      map((response) => response?.content ?? []),
      switchMap((songs: PublicSongResponse[]) => {
        if (!songs.length) {
          return of([]);
        }

        const detailRequests = songs.map((song) =>
          this.http.get<any>(`${environment.apiUrl}/artists/songs/${song.id}`).pipe(
            map((detail) => ({
              id: song.id,
              title: song.title,
              url: this.toAbsoluteAudioUrl(detail?.fileUrl),
            })),
            catchError(() =>
              of({
                id: song.id,
                title: song.title,
                url: '',
              })
            )
          )
        );

        return forkJoin(detailRequests);
      }),
      map((songs) => songs.filter((song) => !!song.url))
    );
  }

  private toAbsoluteAudioUrl(audioFileUrl: string | null | undefined): string {
    const trimmed = (audioFileUrl ?? '').trim();
    if (!trimmed) {
      return '';
    }

    if (/^https?:\/\//i.test(trimmed)) {
      return trimmed;
    }

    const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
    return `${this.apiOrigin}${normalizedPath}`;
  }
}
