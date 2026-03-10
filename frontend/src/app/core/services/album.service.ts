import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AlbumService {

  private baseUrl = `${environment.apiUrl}/artists/albums`;

  constructor(private http: HttpClient) {}

  // ================= CREATE ALBUM =================
  createAlbum(artistId: number, albumData: any): Observable<any> {
    void artistId;
    const payload = {
      title: albumData?.title ?? albumData?.name ?? '',
      description: albumData?.description ?? '',
      releaseDate: albumData?.releaseDate,
      coverImageUrl: albumData?.coverImageUrl ?? ''
    };
    return this.http.post(
      `${this.baseUrl}`,
      payload
    );
  }

  // ================= GET ALL ALBUMS =================
  getAlbums(artistId: number): Observable<any> {
    void artistId;
    return this.http.get<any[]>(`${this.baseUrl}`).pipe(
      map((albums) => ({
        data: (albums ?? []).map((album) => ({
          ...album,
          name: album?.title ?? ''
        }))
      }))
    );
  }

  // ================= GET SINGLE ALBUM =================
  getAlbumById(artistId: number, albumId: number): Observable<any> {
    void artistId;
    return this.http.get(`${this.baseUrl}/${albumId}`);
  }

  // ================= UPDATE ALBUM =================
  updateAlbum(
    artistId: number,
    albumId: number,
    albumData: any
  ): Observable<any> {
    void artistId;
    const payload = {
      title: albumData?.title ?? albumData?.name ?? '',
      description: albumData?.description ?? '',
      releaseDate: albumData?.releaseDate,
      coverImageUrl: albumData?.coverImageUrl ?? ''
    };
    return this.http.put(
      `${this.baseUrl}/${albumId}`,
      payload
    );
  }

  // ================= DELETE ALBUM =================
deleteAlbum(artistId: number, albumId: number) {
  void artistId;
  return this.http.delete(
    `${this.baseUrl}/${albumId}`
  );
}

}
