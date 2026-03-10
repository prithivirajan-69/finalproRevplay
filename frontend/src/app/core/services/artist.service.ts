import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import { Observable, catchError, throwError } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ArtistService {

  private baseUrl = `${environment.apiUrl}/artists`;

  constructor(private http: HttpClient) {}
// register
  registerArtist(data: any) {
  const payload = {
    stageName: data?.stageName ?? data?.artistName ?? '',
    bio: data?.bio ?? '',
    profileImageUrl: data?.profileImageUrl ?? ''
  };
  return this.http.post(`${this.baseUrl}/profile`, payload);
}

  ensureArtistProfile(data: any): Observable<any> {
    return this.getArtistProfile(0).pipe(
      catchError((err) => {
        if (err?.status === 404) {
          return this.registerArtist(data);
        }
        return throwError(() => err);
      })
    );
  }

  getArtistProfile(artistId: number): Observable<any> {
    void artistId;
    return this.http.get(`${this.baseUrl}/profile`);
  }

  updateArtistProfile(artistId: number, data: any): Observable<any> {
    void artistId;
    const payload = {
      stageName: data?.stageName ?? data?.artistName ?? '',
      bio: data?.bio ?? '',
      profileImageUrl: data?.profileImageUrl ?? ''
    };
    return this.http.put(`${this.baseUrl}/profile`, payload);
  }

  uploadProfileImage(artistId: number, file: File): Observable<any> {
    void artistId;
    void file;
    return this.http.get(`${this.baseUrl}/profile`);
  }

  uploadBannerImage(artistId: number, file: File): Observable<any> {
    void artistId;
    void file;
    return this.http.get(`${this.baseUrl}/profile`);
  }
}
