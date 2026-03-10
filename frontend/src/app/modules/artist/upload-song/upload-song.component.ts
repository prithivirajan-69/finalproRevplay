import { Component, ElementRef, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { SongService } from 'src/app/core/services/song.service';
import { AuthSessionService } from 'src/app/core/services/auth-session.service';

@Component({
  selector: 'app-upload-song',
  templateUrl: './upload-song.component.html',
  styleUrls: ['./upload-song.component.css']
})
export class UploadSongComponent {

  uploadForm!: FormGroup;
  selectedFile: File | null = null;
  artistId = 0;
  @ViewChild('audioFileInput') audioFileInput?: ElementRef<HTMLInputElement>;

  constructor(
    private fb: FormBuilder,
    private songService: SongService,
    private authSessionService: AuthSessionService
  ) {
    this.artistId = this.authSessionService.getCurrentUserId() ?? 0;
    this.initForm();
  }

  initForm() {
    this.uploadForm = this.fb.group({
      title: ['', Validators.required],
      genre: [''],
      duration: ['', Validators.required],
      visibility: ['PUBLIC', Validators.required]
    });
  }

  onFileChange(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    this.selectedFile = input?.files?.[0] ?? null;
  }

  clearSelectedFile(): void {
    this.selectedFile = null;
    if (this.audioFileInput?.nativeElement) {
      this.audioFileInput.nativeElement.value = '';
    }
  }

  uploadSong() {

    if (this.uploadForm.invalid || !this.selectedFile) {
      alert('Please fill all required fields');
      return;
    }

    const formData = new FormData();
    formData.append('title', this.uploadForm.value.title);
    formData.append('genre', this.uploadForm.value.genre);
    formData.append('duration', this.uploadForm.value.duration);
    formData.append('visibility', this.uploadForm.value.visibility);
    formData.append('file', this.selectedFile);

    this.songService.uploadSong(this.artistId, formData)
      .subscribe({
        next: () => {
          alert('Song uploaded successfully!');
          this.uploadForm.reset({ visibility: 'PUBLIC' });
          this.clearSelectedFile();
        },
        error: (err) => {
          console.error(err);
          const message =
            err?.error?.message ||
            err?.error?.error ||
            (typeof err?.error === 'string' ? err.error : '') ||
            `Upload failed (${err?.status ?? 'no-status'})`;
          alert(message);
        }
      });
  }
}
