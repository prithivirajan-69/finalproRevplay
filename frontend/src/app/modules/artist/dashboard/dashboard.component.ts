import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { Chart } from 'chart.js/auto';
import {
  AnalyticsService,
  Overview,
  SongAnalytics,
  TopListener,
  TrendResponse
} from 'src/app/core/services/analytics.service';
import { AuthSessionService } from 'src/app/core/services/auth-session.service';

@Component({
  selector: 'app-artist-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('trendCanvas') trendCanvas?: ElementRef<HTMLCanvasElement>;
  artistId = 0;
  overview?: Overview;
  songs: SongAnalytics[] = [];
  topSongs: SongAnalytics[] = [];
  topListeners: TopListener[] = [];
  trends: TrendResponse[] = [];
  trendType: 'daily' | 'weekly' | 'monthly' = 'monthly';
  private trendChart?: Chart;
  private viewReady = false;

  constructor(
    private analyticsService: AnalyticsService,
    private authSessionService: AuthSessionService
  ) {}

  ngAfterViewInit(): void {
    this.viewReady = true;
    this.renderTrendChart();
  }

  ngOnInit(): void {
    this.artistId = this.authSessionService.getCurrentUserId() ?? (Number(localStorage.getItem('artistId')) || 0);
    if (!this.artistId) {
      return;
    }
    this.loadOverview();
    this.loadSongs();
    this.loadTopSongs();
    this.loadTrends();
    this.loadTopListeners();
  }

  loadOverview(): void {
    this.analyticsService.getOverview(this.artistId)
      .subscribe(data => this.overview = data);
  }

  loadSongs(): void {
    this.analyticsService.getSongs(this.artistId)
      .subscribe(data => this.songs = data);
  }

  loadTopSongs(): void {
    this.analyticsService.getTopSongs(this.artistId)
      .subscribe(data => this.topSongs = data);
  }

  loadTrends(): void {
    this.analyticsService.getTrends(this.artistId, this.trendType)
      .subscribe(data => {
        this.trends = data;
        this.renderTrendChart();
      });
  }

  onTrendTypeChange(type: 'daily' | 'weekly' | 'monthly'): void {
    this.trendType = type;
    this.loadTrends();
  }

  loadTopListeners(): void {
    this.analyticsService.getTopListeners(this.artistId)
      .subscribe(data => this.topListeners = data);
  }

  ngOnDestroy(): void {
    if (this.trendChart) {
      this.trendChart.destroy();
      this.trendChart = undefined;
    }
  }

  private renderTrendChart(): void {
    if (!this.viewReady || !this.trendCanvas?.nativeElement) {
      return;
    }

    const canvas = this.trendCanvas.nativeElement;
    const labels = this.trends.map((trend) => trend.label);
    const values = this.trends.map((trend) => trend.count);

    if (this.trendChart) {
      this.trendChart.destroy();
    }

    this.trendChart = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Plays',
            data: values,
            borderColor: '#60a5fa',
            backgroundColor: 'rgba(96,165,250,0.22)',
            tension: 0.32,
            fill: true,
            pointRadius: 3,
            pointHoverRadius: 5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            ticks: {
              color: '#cbd5e1',
              maxRotation: 0,
              autoSkip: true
            },
            grid: {
              color: 'rgba(148,163,184,0.16)'
            }
          },
          y: {
            beginAtZero: true,
            ticks: {
              color: '#cbd5e1',
              precision: 0
            },
            grid: {
              color: 'rgba(148,163,184,0.16)'
            }
          }
        },
        plugins: {
          legend: {
            labels: {
              color: '#e2e8f0'
            }
          }
        }
      }
    });
  }
}
