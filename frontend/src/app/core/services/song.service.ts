import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import { map, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SongService {

  private baseUrl = `${environment.apiUrl}/artists/songs`;

  constructor(private http: HttpClient) {}

  uploadSong(artistId: number, formData: FormData): Observable<any> {
    void artistId;
    return this.http.post(`${this.baseUrl}/upload`, formData);
  }

  updateSong(artistId: number, songId: number, data: any) {
    void artistId;
    return this.http.put(
      `${this.baseUrl}/${songId}`,
       data
    );
  }


  getSongs(artistId: number): Observable<any> {
    void artistId;
    return this.http.get<any[]>(`${this.baseUrl}`).pipe(
      map((songs) => ({ data: songs ?? [] }))
    );
  }

  deleteSong(artistId: number, songId: number): Observable<any> {
    void artistId;
    return this.http.delete(
      `${this.baseUrl}/${songId}`
    );
  }

  addSongToAlbum(artistId: number, songId: number, albumId: number) {
    void artistId;
    return this.http.put(
       `${this.baseUrl}/${songId}`,
     { albumId }
  );
}


removeSongFromAlbum(artistId: number, songId: number) {
  void artistId;
  return this.http.put(
    `${this.baseUrl}/${songId}`,
    { albumId: null }
  );
}

 updateVisibility(artistId: number, songId: number, visibility: string) {
  void artistId;

  return this.http.put(
    `${this.baseUrl}/${songId}/visibility?visibility=${visibility}`,
    {}
  );

}
}
