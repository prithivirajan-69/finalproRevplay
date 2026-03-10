package com.revplay.analytics.service;

import com.revplay.analytics.client.PlayerServiceClient;
import com.revplay.analytics.dto.DailyTrendData;
import com.revplay.analytics.dto.PlayHistoryDto;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AggregationService {

    private static final Logger logger = LoggerFactory.getLogger(AggregationService.class);

    private final PlayerServiceClient playerServiceClient;

    public AggregationService(PlayerServiceClient playerServiceClient) {
        this.playerServiceClient = playerServiceClient;
    }

    @Cacheable(value = "dailyStats", key = "#artistId + '_' + #date")
    public DailyTrendData aggregateDailyStats(Long artistId, LocalDate date) {
        logger.debug("aggregateDailyStats fallback for artist {} on date {}", artistId, date);
        return DailyTrendData.builder()
                .date(date)
                .playCount(0L)
                .uniqueListeners(0L)
                .totalMinutes(0.0)
                .build();
    }

    @Cacheable(value = "completionRate", key = "#songId")
    public Double calculateCompletionRate(Long songId) {
        logger.debug("Calculating completion rate for song {}", songId);

        List<PlayHistoryDto> plays = playerServiceClient.getSongPlayHistory(songId, null, null);

        if (plays.isEmpty()) {
            return 0.0;
        }

        long completedPlays = plays.stream()
                .filter(play -> safeDuration(play) > 0)
                .count();

        double rate = (completedPlays * 100.0) / plays.size();
        return Math.round(rate * 100.0) / 100.0;
    }

    @Cacheable(value = "uniqueListeners", key = "#artistId + '_' + #period")
    public Long calculateUniqueListeners(Long artistId, String period) {
        logger.debug("calculateUniqueListeners fallback for artist {} in period {}", artistId, period);
        return 0L;
    }

    public List<DailyTrendData> aggregateTrends(Long artistId, LocalDate startDate, LocalDate endDate) {
        return aggregateTrendsFromPlays(Collections.emptyList(), startDate, endDate);
    }

    public List<DailyTrendData> aggregateTrendsFromPlays(List<PlayHistoryDto> plays, LocalDate startDate, LocalDate endDate) {
        logger.debug("Aggregating trends from in-memory plays between {} and {}", startDate, endDate);

        Map<LocalDate, List<PlayHistoryDto>> playsByDate = (plays == null ? Collections.<PlayHistoryDto>emptyList() : plays)
                .stream()
                .filter(play -> play.getPlayedAt() != null)
                .collect(Collectors.groupingBy(play -> play.getPlayedAt().toLocalDate()));

        List<DailyTrendData> trends = new ArrayList<>();
        LocalDate currentDate = startDate;
        while (!currentDate.isAfter(endDate)) {
            List<PlayHistoryDto> dailyPlays = playsByDate.getOrDefault(currentDate, Collections.emptyList());
            long playCount = dailyPlays.size();
            long uniqueListeners = dailyPlays.stream().map(PlayHistoryDto::getUserId).distinct().count();
            double totalMinutes = dailyPlays.stream().mapToDouble(play -> safeDuration(play) / 60.0).sum();
            trends.add(DailyTrendData.builder()
                    .date(currentDate)
                    .playCount(playCount)
                    .uniqueListeners(uniqueListeners)
                    .totalMinutes(Math.round(totalMinutes * 100.0) / 100.0)
                    .build());
            currentDate = currentDate.plusDays(1);
        }
        return trends;
    }

    public Long countTotalPlays(List<PlayHistoryDto> plays) {
        return (long) plays.size();
    }

    public Long countUniqueListeners(List<PlayHistoryDto> plays) {
        return plays.stream()
                .map(PlayHistoryDto::getUserId)
                .distinct()
                .count();
    }

    public Double calculateTotalListeningTime(List<PlayHistoryDto> plays) {
        double totalMinutes = plays.stream()
                .mapToDouble(play -> safeDuration(play) / 60.0)
                .sum();
        return Math.round(totalMinutes * 100.0) / 100.0;
    }

    public Double calculateAveragePlayDuration(List<PlayHistoryDto> plays) {
        if (plays.isEmpty()) {
            return 0.0;
        }

        double avgSeconds = plays.stream()
                .mapToDouble(this::safeDuration)
                .average()
                .orElse(0.0);

        return Math.round(avgSeconds * 100.0) / 100.0;
    }

    private double safeDuration(PlayHistoryDto play) {
        Integer duration = play != null ? play.getListenDurationSeconds() : null;
        return duration != null ? duration : 0.0;
    }
}
