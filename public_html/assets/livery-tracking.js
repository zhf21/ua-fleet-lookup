// livery-tracking.js — Final, Authoritative Version

import { loadFleetData, fleetData, setFooterYear } from './shared.js';
import { getSummaryKey, summaryConfig } from './mapping.js';

/* ============================================================
 * LIVERY NORMALIZATION (AUTHORITATIVE)
 * ============================================================ */
function normalizeLivery(raw) {
  const v = (raw || '')
    .toString()
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  // Roll Star Alliance variants into parent liveries
  if (v.includes('evo blue')) return 'Evo Blue';
  if (v.includes('continental globe')) return 'Continental Globe';

  if (v === 'in progress') return 'In Progress';

  return 'Other';
}

/* ============================================================
 * BUILD LIVERY DISTRIBUTION TABLE + PIE
 * ============================================================ */
function buildLiveryDistribution() {
  const container = document.getElementById('livery-breakdown');
  const canvas = document.getElementById('liveryChart');
  if (!container || !canvas) return;

  const total = fleetData.length;

  const counts = {
    'Evo Blue': 0,
    'Continental Globe': 0,
    'Other': 0,
    'In Progress': 0
  };

  fleetData.forEach(r => {
    const bucket = normalizeLivery(r['Livery']);
    counts[bucket]++;
  });

  /* ---------- Table ---------- */
  container.innerHTML = `
    <table class="breakdown-table">
      <thead>
        <tr>
          <th>Livery</th>
          <th class="numeric">Count</th>
          <th class="numeric">% of Fleet</th>
        </tr>
      </thead>
      <tbody>
        ${['Evo Blue','Continental Globe','Other','In Progress']
          .map(name => {
            const count = counts[name];
            const pct = total ? ((count / total) * 100).toFixed(2) : '0.00';
            return `
              <tr>
                <td>${name}</td>
                <td class="numeric">${count}</td>
                <td class="numeric">${pct}%</td>
              </tr>`;
          })
          .join('')}
      </tbody>
      <tfoot>
        <tr class="breakdown-total-row">
          <td><strong>Total Fleet</strong></td>
          <td class="numeric"><strong>${total}</strong></td>
          <td class="numeric"><strong>100.00%</strong></td>
        </tr>
      </tfoot>
    </table>
  `;

  /* ---------- Pie Chart ---------- */
  const ctx = canvas.getContext('2d');

  new Chart(ctx, {
    type: 'pie',
    data: {
      labels: [
        'Evo Blue',
        'Continental Globe',
        'Other',
        'In Progress'
      ],
      datasets: [{
        data: [
          counts['Evo Blue'],
          counts['Continental Globe'],
          counts['Other'],
          counts['In Progress']
        ],
        backgroundColor: [
          '#064596', // Evo Blue
          '#003399', // Continental Globe
          '#A3A3A4', // Other
          '#FFA500'  // In Progress
        ]
      }]
    },
    options: {
      responsive: false,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          onClick: () => {}
        }
      }
    }
  });
}

/* ============================================================
 * PAINTED VS TOTAL BY AIRCRAFT TYPE
 * ============================================================ */
function buildPaintedByType() {
  const container = document.getElementById('painted-by-type');
  if (!container) return;

  const groups = {};
  summaryConfig.forEach(({ key }) => (groups[key] = []));

  fleetData.forEach(r => {
    const key = getSummaryKey(r['Aircraft Type']);
    if (key && groups[key]) groups[key].push(r);
  });

  let html = `
    <table class="breakdown-table painted-type-table">
      <thead>
        <tr>
          <th>Aircraft Type</th>
          <th class="numeric">Painted (Evo Blue)</th>
          <th class="numeric">Total Fleet</th>
          <th class="numeric">% Painted</th>
        </tr>
      </thead>
      <tbody>
  `;

  summaryConfig.forEach(({ key, label }) => {
    const rows = groups[key];
    if (!rows || rows.length === 0) return;

    let painted = 0;
    rows.forEach(r => {
      if (normalizeLivery(r['Livery']) === 'Evo Blue') painted++;
    });

    const total = rows.length;
    const pct = total ? ((painted / total) * 100).toFixed(2) : '0.00';

    html += `
      <tr>
        <td>${label}</td>
        <td class="numeric">${painted}</td>
        <td class="numeric">${total}</td>
        <td class="numeric">${pct}%</td>
      </tr>
    `;
  });

  // Fleet totals
  let paintedTotal = 0;
  fleetData.forEach(r => {
    if (normalizeLivery(r['Livery']) === 'Evo Blue') paintedTotal++;
  });

  const grandTotal = fleetData.length;
  const pctFleet = ((paintedTotal / grandTotal) * 100).toFixed(2);

  html += `
      </tbody>
      <tfoot>
        <tr class="breakdown-total-row">
          <td><strong>TOTAL FLEET</strong></td>
          <td class="numeric"><strong>${paintedTotal}</strong></td>
          <td class="numeric"><strong>${grandTotal}</strong></td>
          <td class="numeric"><strong>${pctFleet}%</strong></td>
        </tr>
      </tfoot>
    </table>
  `;

  container.innerHTML = html;
}

/* ============================================================
 * INIT
 * ============================================================ */
function initializePage() {
  setFooterYear();
  buildLiveryDistribution();
  buildPaintedByType();
}

loadFleetData()
  .then(initializePage)
  .catch(err =>
    console.error('Error loading fleet data for Livery Tracking:', err)
  );