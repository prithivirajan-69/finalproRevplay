import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

export interface UserProfile {
  username: string;
  email: string;
  displayName: string;
  bio: string;
  profileImage: string;
}

export interface UserProfileUpdate {
  username: string;
  email: string;
  displayName: string;
  bio: string;
  profileImage: string;
}

export interface UserStats {
  totalPlaylists: number;
  totalFavorites: number;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private baseUrl = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient, private authService: AuthService) {}

  getProfile(username: string = this.getUsername()): Observable<UserProfile> {
    void username;
    return this.http.get<any>(`${this.baseUrl}/profile`).pipe(map((profile) => this.toUserProfile(profile)));
  }

  updateProfile(data: UserProfileUpdate, username: string = this.getUsername()): Observable<UserProfile> {
    void username;
    const payload = {
      username: data?.username ?? '',
      bio: data?.bio ?? '',
      profileImageUrl: data?.profileImage ?? ''
    };
    return this.http.put<any>(`${this.baseUrl}/profile`, payload).pipe(map((profile) => this.toUserProfile(profile)));
  }

  getStats(username: string = this.getUsername()): Observable<UserStats> {
    void username;
    return this.http.get<any>(`${this.baseUrl}/stats`).pipe(
      map((stats) => ({
        totalPlaylists: Number(stats?.playlistCount ?? 0),
        totalFavorites: Number(stats?.favoriteCount ?? 0)
      }))
    );
  }

  private getUsername(): string {
    return this.authService.getCurrentUsername();
  }

  private toUserProfile(profile: any): UserProfile {
    return {
      username: profile?.username ?? '',
      email: '',
      displayName: profile?.username ?? '',
      bio: profile?.bio ?? '',
      profileImage: profile?.profileImageUrl ?? ''
    };
  }
}
