package com.revplay.artist.service;

import com.revplay.artist.exception.ResourceNotFoundException;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {

    @Value("${app.upload.dir:uploads/audio}")
    private String uploadDirConfig;

    private Path uploadDir;

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            ".mp3", ".wav", ".mpeg", ".m4a", ".aac", ".ogg", ".opus", ".flac"
    );

    @PostConstruct
    public void init() {
        try {
            this.uploadDir = Paths.get(uploadDirConfig).toAbsolutePath().normalize();
            Files.createDirectories(this.uploadDir);
        } catch (IOException e) {
            throw new IllegalStateException("Failed to initialize audio upload directory", e);
        }
    }

    public String storeAudioFile(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Audio file is required");
        }

        String originalName = file.getOriginalFilename();
        String extension = extractExtension(originalName).toLowerCase(Locale.ROOT);

        String contentType = file.getContentType();
        boolean mimeLooksAudio = contentType != null && contentType.toLowerCase(Locale.ROOT).startsWith("audio/");
        boolean extensionAllowed = ALLOWED_EXTENSIONS.contains(extension);

        if (!mimeLooksAudio && !extensionAllowed) {
            throw new IllegalArgumentException("Only audio files are supported");
        }

        String storedFileName = UUID.randomUUID() + extension;

        try {
            Path target = uploadDir.resolve(storedFileName).normalize();
            if (!target.startsWith(uploadDir)) {
                throw new IllegalArgumentException("Invalid file path");
            }

            Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
            return storedFileName;
        } catch (IOException e) {
            throw new IllegalStateException("Failed to store audio file", e);
        }
    }

    public Resource loadAudioAsResource(String fileName) {
        try {
            Path filePath = uploadDir.resolve(fileName).normalize();
            if (!filePath.startsWith(uploadDir)) {
                throw new ResourceNotFoundException("Invalid file path");
            }

            Resource resource = new UrlResource(filePath.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("Audio file not found: " + fileName);
            }
            return resource;
        } catch (MalformedURLException e) {
            throw new ResourceNotFoundException("Audio file not found: " + fileName);
        }
    }

    private String extractExtension(String fileName) {
        if (fileName == null) {
            return "";
        }

        int lastDot = fileName.lastIndexOf('.');
        if (lastDot < 0 || lastDot == fileName.length() - 1) {
            return "";
        }

        return fileName.substring(lastDot);
    }
}
