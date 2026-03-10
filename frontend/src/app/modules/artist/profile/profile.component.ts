import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ArtistService } from 'src/app/core/services/artist.service';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../../core/services/auth.service';
import { UserService } from 'src/app/core/services/user.service';
import { Router } from '@angular/router';

@Component({
  selector: 'app-profile',
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.css']
})
export class ProfileComponent implements OnInit {

  profileForm!: FormGroup;
  profileData: any = null;
  isEditMode: boolean = false;
  hasArtistProfile = false;

  constructor(
    private fb: FormBuilder,
    private artistService: ArtistService,
    private authService: AuthService,
    private userService: UserService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.profileForm = this.fb.group({
      stageName: [''],
      bio: [''],
      profileImageUrl: ['']
    });

    this.loadProfile();
  }

  loadProfile() {
    this.artistService.getArtistProfile(0)
      .subscribe({
        next: (res: any) => {
          this.hasArtistProfile = true;
          this.profileData = res;
          this.patchFormFromProfile();
        },
        error: (err: HttpErrorResponse) => {
          if (err.status === 404) {
            this.hasArtistProfile = false;
            this.loadFallbackFromUserProfile();
          } else {
            console.error(err);
          }
        }
      });
  }

  private patchFormFromProfile(): void {
    if (!this.profileData) {
      return;
    }

    this.profileForm.patchValue({
      stageName: this.profileData.stageName ?? '',
      bio: this.profileData.bio ?? '',
      profileImageUrl: this.profileData.profileImageUrl ?? ''
    });
  }

  private loadFallbackFromUserProfile(): void {
    this.userService.getProfile().subscribe({
      next: (user) => {
        const fallbackStageName =
          this.normalizeStageName(user.displayName) ||
          this.normalizeStageName(user.username) ||
          this.normalizeStageName(this.authService.getCurrentUsername()) ||
          this.normalizeStageName(this.authService.getCurrentEmail()) ||
          'Artist';

        this.profileData = {
          stageName: fallbackStageName,
          bio: user.bio ?? '',
          profileImageUrl: user.profileImage ?? '',
          verified: false
        };
        this.patchFormFromProfile();
      },
      error: () => {
        const username = this.authService.getCurrentUsername();
        const email = this.authService.getCurrentEmail();
        this.profileData = {
          stageName: this.normalizeStageName(username) || this.normalizeStageName(email) || 'Artist',
          bio: '',
          profileImageUrl: '',
          verified: false
        };
        this.patchFormFromProfile();
      }
    });
  }

  private normalizeStageName(value: string | null | undefined): string {
    const normalized = (value ?? '').trim();
    if (!normalized) {
      return '';
    }
    if (normalized.includes('@')) {
      return normalized.split('@')[0].trim();
    }
    return normalized;
  }

  enableEdit() {
    this.isEditMode = true;
  }

  cancelEdit() {
    this.isEditMode = false;
    this.patchFormFromProfile();
  }

  updateProfile() {
    const request$ = this.hasArtistProfile
      ? this.artistService.updateArtistProfile(0, this.profileForm.value)
      : this.artistService.registerArtist(this.profileForm.value);

    request$.subscribe(() => {
        alert('Profile updated successfully');
        this.isEditMode = false;
        this.loadProfile();
      });
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/home/login']);
  }
}
