let branchRateChart = null;
let branchPackageChart = null;
let topRecruitersChart = null;
let offerTypeChart = null;
let cgpaSalaryChart = null;

const PALETTE = {
  blue: '#0f62fe',
  blueSoft: 'rgba(15, 98, 254, 0.85)',
  teal: '#009d9a',
  purple: '#8a3ffc',
  amber: '#f59e0b',
  emerald: '#16a34a',
  slate: '#64748b'
};

export function computeAnalytics(students) {
  const total = students.length;
  const placedStudents = students.filter((s) => s.placed === 'Yes');
  const placedCount = placedStudents.length;
  const placementRate = total > 0 ? (placedCount / total) * 100 : 0;

  const packages = placedStudents.map((s) => Number(s.package_lpa) || 0).filter((p) => p > 0);
  const avgPackage = packages.length > 0 ? packages.reduce((a, b) => a + b, 0) / packages.length : 0;
  const sortedPackages = [...packages].sort((a, b) => a - b);
  const medianPackage =
    sortedPackages.length === 0
      ? 0
      : sortedPackages.length % 2 === 1
      ? sortedPackages[Math.floor(sortedPackages.length / 2)]
      : (sortedPackages[sortedPackages.length / 2 - 1] + sortedPackages[sortedPackages.length / 2]) / 2;

  let maxPackage = 0;
  let topStudent = null;
  placedStudents.forEach((s) => {
    const pkg = Number(s.package_lpa) || 0;
    if (pkg > maxPackage) {
      maxPackage = pkg;
      topStudent = s;
    }
  });

  // Branch stats
  const branches = ['CSE', 'IT', 'ECE', 'EE', 'ME', 'CE'];
  const branchStats = branches.map((branch) => {
    const branchTotal = students.filter((s) => s.branch === branch);
    const branchPlaced = branchTotal.filter((s) => s.placed === 'Yes');
    const rate = branchTotal.length > 0 ? (branchPlaced.length / branchTotal.length) * 100 : 0;
    const avgPkg =
      branchPlaced.length > 0
        ? branchPlaced.reduce((sum, s) => sum + (Number(s.package_lpa) || 0), 0) / branchPlaced.length
        : 0;
    return {
      branch,
      total: branchTotal.length,
      placed: branchPlaced.length,
      rate: Number(rate.toFixed(1)),
      avgPackage: Number(avgPkg.toFixed(2))
    };
  });

  // Top Recruiters
  const companyMap = {};
  placedStudents.forEach((s) => {
    const comp = (s.company || '').trim();
    if (comp && comp !== '-') {
      companyMap[comp] = (companyMap[comp] || 0) + 1;
    }
  });
  const topRecruiters = Object.entries(companyMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  // Offer type split
  const onCampus = placedStudents.filter((s) => s.offer_type === 'On-Campus').length;
  const offCampus = placedStudents.filter((s) => s.offer_type === 'Off-Campus').length;

  // CGPA vs Salary scatter points
  const scatterPoints = placedStudents.map((s) => ({
    x: Number(s.cgpa),
    y: Number(s.package_lpa),
    name: s.name,
    branch: s.branch,
    company: s.company
  }));

  return {
    total,
    placedCount,
    unplacedCount: total - placedCount,
    placementRate,
    avgPackage,
    medianPackage,
    maxPackage,
    topStudent,
    companyCount: Object.keys(companyMap).length,
    onCampus,
    offCampus,
    branchStats,
    topRecruiters,
    scatterPoints
  };
}

export function renderAllCharts(analytics) {
  const commonFont = { family: "'Inter', sans-serif", size: 12 };

  // 1. Branch Placement Rate (Bar)
  const ctx1 = document.getElementById('branchRateChart');
  if (ctx1) {
    if (branchRateChart) branchRateChart.destroy();
    branchRateChart = new Chart(ctx1, {
      type: 'bar',
      data: {
        labels: analytics.branchStats.map((b) => b.branch),
        datasets: [
          {
            label: 'Placement Rate (%)',
            data: analytics.branchStats.map((b) => b.rate),
            backgroundColor: PALETTE.blueSoft,
            borderRadius: 6,
            maxBarThickness: 42
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const b = analytics.branchStats[ctx.dataIndex];
                return ` ${b.rate}% (${b.placed}/${b.total} students)`;
              }
            }
          }
        },
        scales: {
          y: { beginAtZero: true, max: 100, ticks: { font: commonFont, callback: (v) => `${v}%` } },
          x: { grid: { display: false }, ticks: { font: commonFont } }
        }
      }
    });
  }

  // 2. Branch Average Package (Bar)
  const ctx2 = document.getElementById('branchPackageChart');
  if (ctx2) {
    if (branchPackageChart) branchPackageChart.destroy();
    branchPackageChart = new Chart(ctx2, {
      type: 'bar',
      data: {
        labels: analytics.branchStats.map((b) => b.branch),
        datasets: [
          {
            label: 'Avg Package (LPA)',
            data: analytics.branchStats.map((b) => b.avgPackage),
            backgroundColor: PALETTE.teal,
            borderRadius: 6,
            maxBarThickness: 42
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.parsed.y.toFixed(2)} LPA`
            }
          }
        },
        scales: {
          y: { beginAtZero: true, ticks: { font: commonFont, callback: (v) => `${v} LPA` } },
          x: { grid: { display: false }, ticks: { font: commonFont } }
        }
      }
    });
  }

  // 3. Top Recruiters (Horizontal Bar)
  const ctx3 = document.getElementById('topRecruitersChart');
  if (ctx3) {
    if (topRecruitersChart) topRecruitersChart.destroy();
    topRecruitersChart = new Chart(ctx3, {
      type: 'bar',
      data: {
        labels: analytics.topRecruiters.map((r) => r[0]),
        datasets: [
          {
            label: 'Students Hired',
            data: analytics.topRecruiters.map((r) => r[1]),
            backgroundColor: PALETTE.purple,
            borderRadius: 5,
            maxBarThickness: 22
          }
        ]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: { beginAtZero: true, ticks: { stepSize: 1, font: commonFont } },
          y: { grid: { display: false }, ticks: { font: commonFont } }
        }
      }
    });
  }

  // 4. Offer Type Split (Doughnut)
  const ctx4 = document.getElementById('offerTypeChart');
  if (ctx4) {
    if (offerTypeChart) offerTypeChart.destroy();
    offerTypeChart = new Chart(ctx4, {
      type: 'doughnut',
      data: {
        labels: ['On-Campus', 'Off-Campus'],
        datasets: [
          {
            data: [analytics.onCampus, analytics.offCampus],
            backgroundColor: [PALETTE.blue, PALETTE.amber],
            borderWidth: 2,
            borderColor: '#ffffff'
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { font: commonFont, padding: 16, usePointStyle: true }
          }
        }
      }
    });
  }

  // 5. CGPA vs Salary (Scatter)
  const ctx5 = document.getElementById('cgpaSalaryChart');
  if (ctx5) {
    if (cgpaSalaryChart) cgpaSalaryChart.destroy();
    cgpaSalaryChart = new Chart(ctx5, {
      type: 'scatter',
      data: {
        datasets: [
          {
            label: 'Placed Students',
            data: analytics.scatterPoints,
            backgroundColor: 'rgba(15, 98, 254, 0.78)',
            borderColor: '#0f62fe',
            pointRadius: 5.5,
            pointHoverRadius: 8
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const pt = ctx.raw;
                return `${pt.name} (${pt.branch}) • CGPA: ${pt.x} • ${pt.y} LPA (${pt.company})`;
              }
            }
          }
        },
        scales: {
          x: {
            title: { display: true, text: 'CGPA (out of 10)', font: commonFont },
            min: 6.0,
            max: 10.0,
            ticks: { font: commonFont }
          },
          y: {
            title: { display: true, text: 'Package (LPA)', font: commonFont },
            beginAtZero: true,
            ticks: { font: commonFont }
          }
        }
      }
    });
  }
}
