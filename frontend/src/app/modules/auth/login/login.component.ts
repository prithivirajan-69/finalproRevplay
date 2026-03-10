import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { Router } from '@angular/router';
import { ArtistService } from 'src/app/core/services/artist.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css'],
})
export class LoginComponent {
  loginForm: FormGroup;
  loading = false;
  successMessage = '';
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private artistService: ArtistService
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });
  }

  onSubmit(): void {
    this.successMessage = '';
    this.errorMessage = '';

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading = true;

    const { email, password } = this.loginForm.value;
    const payload = {
      email,
      password,
    };

    this.authService.login(payload).subscribe({
      next: (response) => {
        const token = response?.accessToken;
        if (token) {
          this.authService.saveSession(token, response?.email, response?.refreshToken);
          this.successMessage = 'Login successful';

          const responseRole = response?.role ?? this.authService.getUserRole();
          if (responseRole === 'ARTIST') {
            const artistId = response?.userId;
            if (artistId) {
              this.authService.saveArtistId(artistId);
            }
            const stageName = this.getStageNameFromEmail(response?.email || email);
            this.artistService.ensureArtistProfile({
              stageName,
              bio: '',
              profileImageUrl: '',
            }).subscribe({
              next: () => {
                this.router.navigate([this.authService.getDefaultRouteForCurrentRole()]);
                this.loading = false;
              },
              error: () => {
                this.router.navigate([this.authService.getDefaultRouteForCurrentRole()]);
                this.loading = false;
              }
            });
            return;
          } else {
            localStorage.removeItem('artistId');
            this.router.navigate([this.authService.getDefaultRouteForCurrentRole()]);
          }
        } else {
          this.errorMessage = 'Token not found in response';
        }
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage =
          error?.error?.message || 'Login failed. Please try again.';
        this.loading = false;
      },
    });
  }

  private getStageNameFromEmail(email: string): string {
    const normalized = (email ?? '').trim();
    if (!normalized) {
      return 'Artist';
    }
    return normalized.includes('@') ? normalized.split('@')[0] : normalized;
  }
}
