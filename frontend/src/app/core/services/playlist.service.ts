import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin, map, Observable, of, switchMap } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

export interface Playlist {
  id: number;
  name: string;
  description: string;
  songIds: number[];
  isPublic: boolean;
}

@Injectable({ providedIn: 'root' })
export class PlaylistService {

  private baseUrl = `${environment.apiUrl}/playlists`;

  constructor(private http: HttpClient, private authService: AuthService) {}

  create(data: { name: string; description: string; isPublic?: boolean }, username: string = this.getUsername()): Observable<Playlist> {
    void username;
    return this.http.post<any>(`${this.baseUrl}`, {
      name: data.name,
      description: data.description,
      isPublic: data.isPublic ?? false,
    }).pipe(map((item) => this.toPlaylist(item)));
  }

  getAll(username: string = this.getUsername()): Observable<Playlist[]> {
    void username;
    return this.http.get<any[]>(`${this.baseUrl}`).pipe(
      switchMap((items) => {
        const playlists = (items ?? []).map((item) => this.toPlaylist(item));
        if (!playlists.length) {
          return of(playlists);
        }

        return forkJoin(
          playlists.map((playlist) =>
            this.getById(playlist.id).pipe(
              map((detail) => ({ ...playlist, songIds: detail.songIds }))
            )
          )
        );
      })
    );
  }

  update(playlistId: number, data: { name: string; description: string; isPublic?: boolean }, username: string = this.getUsername()): Observable<Playlist> {
    void username;
    return this.http.put<any>(`${this.baseUrl}/${playlistId}`, {
      name: data.name,
      description: data.description,
      isPublic: data.isPublic ?? false,
    }).pipe(map((item) => this.toPlaylist(item)));
  }

  delete(playlistId: number, username: string = this.getUsername()) {
    void username;
    return this.http.delete(`${this.baseUrl}/${playlistId}`);
  }

  addSong(playlistId: number, songId: number, position?: number, username: string = this.getUsername()): Observable<void> {
    void username;
    return this.http.post<void>(`${this.baseUrl}/${playlistId}/songs`, { songId, position });
  }

  removeSong(playlistId: number, songId: number, username: string = this.getUsername()): Observable<void> {
    void username;
    return this.http.delete<void>(`${this.baseUrl}/${playlistId}/songs/${songId}`);
  }

  private getUsername(): string {
    return this.authService.getCurrentUsername();
  }

  private getById(playlistId: number): Observable<Playlist> {
    return this.http.get<any>(`${this.baseUrl}/${playlistId}`).pipe(map((item) => this.toPlaylist(item)));
  }

  private toPlaylist(item: any): Playlist {
    return {
      id: Number(item?.id ?? 0),
      name: item?.name ?? '',
      description: item?.description ?? '',
      songIds: (item?.songs ?? []).map((song: any) => Number(song?.songId ?? song?.id)).filter((id: number) => Number.isFinite(id)),
      isPublic: Boolean(item?.isPublic ?? false),
    };
  }
}
