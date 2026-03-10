package com.revplay.artist.controller;

import com.revplay.artist.dto.SongResponse;
import com.revplay.artist.dto.SongUpdateRequest;
import com.revplay.artist.dto.SongUploadRequest;
import com.revplay.artist.entity.Visibility;
import com.revplay.artist.service.FileStorageService;
import com.revplay.artist.service.SongService;
import jakarta.validation.Valid;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/artists/songs")
public class SongController {

    private final SongService songService;
    private final FileStorageService fileStorageService;

    public SongController(SongService songService, FileStorageService fileStorageService) {
        this.songService = songService;
        this.fileStorageService = fileStorageService;
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<SongResponse> uploadSong(
            @RequestHeader("X-User-Id") Long userId,
            @Valid @RequestBody SongUploadRequest request) {
        SongResponse response = songService.uploadSong(userId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<SongResponse> uploadSongFile(
            @RequestHeader("X-User-Id") Long userId,
            @RequestParam String title,
            @RequestParam Integer duration,
            @RequestParam String genre,
            @RequestParam(defaultValue = "PUBLIC") Visibility visibility,
            @RequestParam(required = false) Long albumId,
            @RequestParam(required = false) String coverImageUrl,
            @RequestPart("file") MultipartFile file) {

        SongResponse response = songService.uploadSongWithFile(
                userId,
                title,
                duration,
                genre,
                visibility,
                albumId,
                coverImageUrl,
                file
        );

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public ResponseEntity<List<SongResponse>> getSongs(
            @RequestHeader("X-User-Id") Long userId) {
        List<SongResponse> songs = songService.getSongsByArtist(userId);
        return ResponseEntity.ok(songs);
    }

    @GetMapping("/{songId}")
    public ResponseEntity<SongResponse> getSong(
            @PathVariable Long songId) {
        SongResponse response = songService.getSong(songId);
        return ResponseEntity.ok(response);
    }

    @PutMapping("/{songId}")
    public ResponseEntity<SongResponse> updateSong(
            @RequestHeader("X-User-Id") Long userId,
            @PathVariable Long songId,
            @Valid @RequestBody SongUpdateRequest request) {
        SongResponse response = songService.updateSong(userId, songId, request);
        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{songId}")
    public ResponseEntity<Void> deleteSong(
            @RequestHeader("X-User-Id") Long userId,
            @PathVariable Long songId) {
        songService.deleteSong(userId, songId);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{songId}/visibility")
    public ResponseEntity<SongResponse> updateVisibility(
            @RequestHeader("X-User-Id") Long userId,
            @PathVariable Long songId,
            @RequestParam Visibility visibility) {
        SongUpdateRequest request = SongUpdateRequest.builder()
                .visibility(visibility)
                .build();
        SongResponse response = songService.updateSong(userId, songId, request);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/files/{fileName:.+}")
    public ResponseEntity<Resource> streamAudioFile(@PathVariable String fileName) {
        Resource resource = fileStorageService.loadAudioAsResource(fileName);
        MediaType mediaType = MediaTypeFactory.getMediaType(fileName).orElse(MediaType.APPLICATION_OCTET_STREAM);

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + resource.getFilename() + "\"")
                .body(resource);
    }
}
