/**
 * StudyNova AI - High-fidelity Chart.js Data Visualizations
 */

class AnalyticsCharts {
  constructor() {
    this.trendChart = null;
    this.radarChart = null;
    this.accuracyChart = null;
    this.doughnutChart = null;
  }

  initAll() {
    this.initTrendChart();
    this.initRadarChart();
    this.initAccuracyChart();
    this.initDoughnutChart();
  }

  // 1. Weekly Study Time Trend Area Chart
  initTrendChart() {
    const ctx = document.getElementById('chart-study-trend');
    if (!ctx) return;

    if (this.trendChart) this.trendChart.destroy();

    const data = StudyData.analytics.weeklyStudyHours;

    // Create gradient
    const gradient = ctx.getContext('2d').createLinearGradient(0, 0, 0, 260);
    gradient.addColorStop(0, 'rgba(168, 85, 247, 0.45)');
    gradient.addColorStop(1, 'rgba(168, 85, 247, 0.0)');

    this.trendChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.labels,
        datasets: [
          {
            label: 'Hours Studied',
            data: data.hours,
            borderColor: '#a855f7',
            borderWidth: 3,
            backgroundColor: gradient,
            fill: true,
            tension: 0.4,
            pointBackgroundColor: '#c084fc',
            pointBorderColor: '#070814',
            pointBorderWidth: 2,
            pointRadius: 5,
            pointHoverRadius: 8
          },
          {
            label: 'Daily Target Goal',
            data: data.target,
            borderColor: 'rgba(6, 182, 212, 0.7)',
            borderWidth: 2,
            borderDash: [5, 5],
            fill: false,
            tension: 0.2,
            pointRadius: 0
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: 'top',
            labels: {
              color: '#94a3b8',
              font: { family: "'Plus Jakarta Sans', sans-serif", size: 12 }
            }
          },
          tooltip: {
            backgroundColor: 'rgba(15, 23, 42, 0.9)',
            titleColor: '#f8fafc',
            bodyColor: '#cbd5e1',
            borderColor: 'rgba(168, 85, 247, 0.4)',
            borderWidth: 1,
            padding: 12,
            callbacks: {
              label: (context) => ` ${context.dataset.label}: ${context.raw} hrs`
            }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            ticks: { color: '#94a3b8' }
          },
          y: {
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            ticks: { color: '#94a3b8', callback: (v) => `${v}h` },
            suggestedMin: 0,
            suggestedMax: 8
          }
        }
      }
    });
  }

  // 2. Subject Mastery Radar Chart
  initRadarChart() {
    const ctx = document.getElementById('chart-subject-radar');
    if (!ctx) return;

    if (this.radarChart) this.radarChart.destroy();

    const data = StudyData.analytics.subjectMastery;

    this.radarChart = new Chart(ctx, {
      type: 'radar',
      data: {
        labels: data.labels,
        datasets: [
          {
            label: 'Your Current Mastery (%)',
            data: data.scores,
            backgroundColor: 'rgba(6, 182, 212, 0.25)',
            borderColor: '#22d3ee',
            borderWidth: 2,
            pointBackgroundColor: '#38bdf8',
            pointBorderColor: '#0e1129',
            pointRadius: 4
          },
          {
            label: 'Class Benchmark (%)',
            data: data.benchmarks,
            backgroundColor: 'rgba(168, 85, 247, 0.15)',
            borderColor: 'rgba(168, 85, 247, 0.6)',
            borderWidth: 1.5,
            borderDash: [4, 4],
            pointRadius: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: true,
            position: 'bottom',
            labels: { color: '#94a3b8', font: { size: 11 } }
          }
        },
        scales: {
          r: {
            angleLines: { color: 'rgba(255, 255, 255, 0.08)' },
            grid: { color: 'rgba(255, 255, 255, 0.08)' },
            pointLabels: {
              color: '#cbd5e1',
              font: { family: "'Outfit', sans-serif", size: 11, weight: '500' }
            },
            ticks: {
              backdropColor: 'transparent',
              color: '#64748b',
              stepSize: 20
            },
            suggestedMin: 40,
            suggestedMax: 100
          }
        }
      }
    });
  }

  // 3. Test Accuracy Progression Bar Chart
  initAccuracyChart() {
    const ctx = document.getElementById('chart-accuracy-trend');
    if (!ctx) return;

    if (this.accuracyChart) this.accuracyChart.destroy();

    const data = StudyData.analytics.testAccuracyTrend;

    this.accuracyChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.labels,
        datasets: [{
          label: 'Accuracy Score (%)',
          data: data.scores,
          backgroundColor: data.scores.map(s => s >= 85 ? 'rgba(16, 185, 129, 0.8)' : 'rgba(168, 85, 247, 0.8)'),
          borderColor: data.scores.map(s => s >= 85 ? '#10b981' : '#c084fc'),
          borderWidth: 1.5,
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => ` Score: ${context.raw}%`
            }
          }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#94a3b8' }
          },
          y: {
            grid: { color: 'rgba(255, 255, 255, 0.05)' },
            ticks: { color: '#94a3b8', callback: (v) => `${v}%` },
            suggestedMin: 50,
            suggestedMax: 100
          }
        }
      }
    });
  }

  // 4. Chapter Progress Doughnut Chart
  initDoughnutChart() {
    const ctx = document.getElementById('chart-chapter-doughnut');
    if (!ctx) return;

    if (this.doughnutChart) this.doughnutChart.destroy();

    this.doughnutChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: ['Completed (42)', 'In Progress (14)', 'Unstarted (8)'],
        datasets: [{
          data: [42, 14, 8],
          backgroundColor: [
            '#a855f7', // purple
            '#06b6d4', // cyan
            'rgba(255, 255, 255, 0.1)' // dim
          ],
          borderColor: '#0e1129',
          borderWidth: 3,
          hoverOffset: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '72%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#94a3b8', font: { size: 11 }, padding: 12 }
          }
        }
      }
    });
  }
}

window.analyticsCharts = new AnalyticsCharts();
