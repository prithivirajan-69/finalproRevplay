import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';
import { map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class FavoriteService {

  private baseUrl = `${environment.apiUrl}/favorites`;

  constructor(private http: HttpClient, private authService: AuthService) {}

  add(songId: number, username: string = this.getUsername()) {
    void username;
    return this.http.post(`${this.baseUrl}/${songId}`, {});
  }

  remove(songId: number, username: string = this.getUsername()) {
    void username;
    return this.http.delete(`${this.baseUrl}/${songId}`);
  }

  get(username: string = this.getUsername()) {
    void username;
    return this.http.get<any[]>(`${this.baseUrl}`).pipe(
      map((items) => (items ?? []).map((item) => Number(item?.songId)).filter((id) => Number.isFinite(id)))
    );
  }

  private getUsername(): string {
    return this.authService.getCurrentUsername();
  }
}
