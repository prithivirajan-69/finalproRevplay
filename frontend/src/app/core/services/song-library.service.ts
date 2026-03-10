import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, catchError, map, of, switchMap } from 'rxjs';
import { environment } from 'src/environments/environment';

export interface LibrarySong {
  id: number;
  title: string;
  artist: string;
  album?: string | null;
  genre?: string | null;
  releaseDate?: string | null;
}

export interface LibrarySongDetail {
  id: number;
  title: string;
  artist: string;
  albumName: string | null;
  genre: string | null;
  duration: number | null;
  createdAt: string | null;
}

interface SongResponse {
  id: number;
  title: string;
  artistName: string;
  albumName?: string | null;
  genre?: string | null;
  duration?: number | null;
  createdAt?: string | null;
}

@Injectable({ providedIn: 'root' })
export class SongLibraryService {
  private baseUrl = `${environment.apiUrl}/catalog`;
  private songsPublicUrl = `${environment.apiUrl}/songs/public`;
  private artistSongsPublicUrl = `${environment.apiUrl}/artists/songs/public`;
  private artistSongsUrl = `${environment.apiUrl}/artists/songs`;

  constructor(private http: HttpClient) {}

  private readonly publicRequestOptions = {
    headers: new HttpHeaders({ 'X-Skip-Auth': 'true' })
  };

  getPublicSongs(): Observable<LibrarySong[]> {
    return this.http
      .get<any>(`${this.baseUrl}/songs?page=0&size=200`, this.publicRequestOptions)
      .pipe(
        switchMap((response) => {
          const songs = this.mapCatalogSongs(response?.content ?? []);
          if (songs.length > 0) {
            return of(songs);
          }
          return this.fetchPublicFallbackSongs();
        }),
        catchError(() => this.fetchPublicFallbackSongs())
      );
  }

  getPublicSongById(songId: number): Observable<LibrarySongDetail> {
    return this.http
      .get<any>(`${this.baseUrl}/songs/${songId}`, this.publicRequestOptions)
      .pipe(
        catchError(() => this.http.get<any>(`${this.songsPublicUrl}/${songId}`, this.publicRequestOptions)),
        catchError(() => this.http.get<any>(`${this.artistSongsUrl}/${songId}`, this.publicRequestOptions)),
        map((response) => {
          const song = response;
          return {
            id: song?.id ?? songId,
            title: song?.title ?? '',
            artist: song?.artistName ?? song?.artist?.stageName ?? '',
            albumName: song?.albumTitle ?? null,
            genre: song?.genre ?? null,
            duration: song?.duration ?? null,
            createdAt: song?.releaseDate ?? song?.createdAt ?? null,
          };
        }),
      );
  }

  private mapCatalogSongs(content: any[]): LibrarySong[] {
    return (content ?? []).map((song: any) => ({
      id: song.id,
      title: song.title,
      artist: song.artistName,
      album: song.albumTitle ?? null,
      genre: song.genre ?? null,
      releaseDate: song.releaseDate ?? null,
    }));
  }

  private mapArtistSongs(content: any[]): LibrarySong[] {
    return (content ?? [])
      .filter((song: any) => (song?.visibility ?? '').toUpperCase() === 'PUBLIC')
      .map((song: any) => ({
        id: song.id,
        title: song.title,
        artist: song?.artistName ?? song?.artist?.stageName ?? '',
        album: song?.albumTitle ?? song?.album?.title ?? null,
        genre: song?.genre ?? null,
        releaseDate: song?.releaseDate ?? song?.createdAt ?? null,
      }));
  }

  private fetchPublicFallbackSongs(): Observable<LibrarySong[]> {
    return this.http.get<any>(`${this.songsPublicUrl}?page=0&size=200`, this.publicRequestOptions).pipe(
      map((response) => this.mapArtistSongs(response?.content ?? [])),
      switchMap((songs) => {
        if (songs.length > 0) {
          return of(songs);
        }
        return this.http.get<any>(`${this.artistSongsPublicUrl}?page=0&size=200`, this.publicRequestOptions).pipe(
          map((response) => this.mapArtistSongs(response?.content ?? response ?? [])),
          catchError(() => of([]))
        );
      }),
      catchError(() =>
        this.http.get<any[]>(this.artistSongsUrl, this.publicRequestOptions).pipe(
          map((artistSongs) => this.mapArtistSongs(artistSongs ?? [])),
          catchError(() => of([]))
        )
      )
    );
  }
}
