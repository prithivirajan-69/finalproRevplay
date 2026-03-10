import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { catchError, map, Observable, of, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class SongService {
  private baseUrl = `${environment.apiUrl}/catalog`;
  private songsPublicUrl = `${environment.apiUrl}/songs/public`;
  private artistSongsPublicUrl = `${environment.apiUrl}/artists/songs/public`;
  private artistSongsUrl = `${environment.apiUrl}/artists/songs`;

  constructor(private http: HttpClient) {}

  private readonly publicRequestOptions = {
    headers: new HttpHeaders({ 'X-Skip-Auth': 'true' })
  };

  getSongs(
    page: number,
    size: number,
    filters?: { title?: string; genre?: string; album?: string; releaseYear?: string; sort?: string }
  ): Observable<any> {
    let params = new HttpParams()
      .set('page', page)
      .set('size', size);   

    return this.http.get<any>(`${this.baseUrl}/songs`, { ...this.publicRequestOptions, params }).pipe(
      switchMap((response) => {
        const catalogContent = this.mapCatalogSongs(response?.content ?? []);
        if (catalogContent.length === 0) {
          return this.fetchPublicFallbackSongs();
        }
        return of({ ...response, content: catalogContent });
      }),
      catchError(() => this.fetchPublicFallbackSongs()),
      map((response) => {
        let content = response?.content ?? [];

        if (filters?.title) {
          const title = filters.title.toLowerCase();
          content = content.filter((song: any) => (song?.title ?? '').toLowerCase().includes(title));
        }
        if (filters?.genre) {
          const genre = filters.genre.toLowerCase();
          content = content.filter((song: any) => (song?.genre ?? '').toLowerCase() === genre);
        }
        if (filters?.album) {
          const album = filters.album.toLowerCase();
          content = content.filter((song: any) => (song?.albumName ?? '').toLowerCase().includes(album));
        }

        return {
          ...response,
          content
        };
      })
    );
  }

  search(keyword: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/search?q=${encodeURIComponent(keyword)}`, this.publicRequestOptions).pipe(
      map((response) => {
        const songs = (response?.songs ?? []).map((song: any) => ({
          ...song,
          albumName: song?.albumTitle ?? '',
          releaseDate: song?.releaseDate ?? ''
        }));

        const artistMap = new Map<number, { id: number; name: string }>();
        const albumMap = new Map<number, { id: number; name: string }>();
        songs.forEach((song: any) => {
          if (song?.artistId) {
            artistMap.set(Number(song.artistId), {
              id: Number(song.artistId),
              name: song?.artistName ?? 'Unknown Artist'
            });
          }
          if (song?.albumId) {
            albumMap.set(Number(song.albumId), {
              id: Number(song.albumId),
              name: song?.albumName ?? 'Unknown Album'
            });
          }
        });

        return {
          songs,
          artists: Array.from(artistMap.values()),
          albums: Array.from(albumMap.values())
        };
      })
    );
  }

  getSongById(id: number): Observable<any> {
    return this.http.get(`${this.baseUrl}/songs/${id}`, this.publicRequestOptions).pipe(
      catchError(() => this.http.get(`${this.songsPublicUrl}/${id}`, this.publicRequestOptions)),
      catchError(() => this.http.get(`${this.artistSongsUrl}/${id}`, this.publicRequestOptions))
    );
  }

  getArtistById(id: number): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/artists/${id}`, this.publicRequestOptions).pipe(
      map((artist) => ({
        ...artist,
        name: artist?.stageName ?? '',
        genre: artist?.genre ?? '',
        albums: artist?.albums ?? []
      }))
    );
  }

  getAlbumById(id: number): Observable<any> {
    return this.http.get<any>(`${environment.apiUrl}/artists/albums/${id}`, this.publicRequestOptions).pipe(
      map((album) => ({
        ...album,
        name: album?.title ?? '',
        songs: album?.songs ?? []
      }))
    );
  }

  private mapCatalogSongs(content: any[]): any[] {
    return (content ?? []).map((song: any) => ({
      ...song,
      albumName: song?.albumTitle ?? '',
      releaseDate: song?.releaseDate ?? ''
    }));
  }

  private mapArtistSongs(content: any[]): any[] {
    return (content ?? [])
      .filter((song: any) => (song?.visibility ?? '').toUpperCase() === 'PUBLIC')
      .map((song: any) => ({
        ...song,
        artistName: song?.artistName ?? song?.artist?.stageName ?? '',
        albumName: song?.albumTitle ?? song?.album?.title ?? '',
        releaseDate: song?.releaseDate ?? song?.createdAt ?? ''
      }));
  }

  private fetchPublicFallbackSongs(): Observable<any> {
    return this.http.get<any>(`${this.songsPublicUrl}?page=0&size=200`, this.publicRequestOptions).pipe(
      map((response) => ({
        content: this.mapArtistSongs(response?.content ?? []),
        totalPages: 1
      })),
      switchMap((response) => {
        if ((response.content ?? []).length > 0) {
          return of(response);
        }
        return this.http.get<any>(`${this.artistSongsPublicUrl}?page=0&size=200`, this.publicRequestOptions).pipe(
          map((artistResponse) => ({
            content: this.mapArtistSongs(artistResponse?.content ?? artistResponse ?? []),
            totalPages: 1
          })),
          catchError(() => of({ content: [], totalPages: 1 }))
        );
      }),
      catchError(() =>
        this.http.get<any[]>(this.artistSongsUrl, this.publicRequestOptions).pipe(
          map((artistSongs) => ({
            content: this.mapArtistSongs(artistSongs ?? []),
            totalPages: 1
          })),
          catchError(() => of({ content: [], totalPages: 1 }))
        )
      )
    );
  }
}
