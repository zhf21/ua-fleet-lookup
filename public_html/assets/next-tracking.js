// next-tracking.js — Corrected and Final Version (Option A Logic)

import { loadFleetData, fleetData, setFooterYear } from './shared.js';
import { getSummaryKey, summaryConfig } from './mapping.js';

// --- Build NEXT Cabin Distribution Table + Chart ---
function buildNextDistribution() {
  const container = document.getElementById('next-breakdown');
  const canvas = document.getElementById('nextChart');
  if (!container || !canvas) return;

  const total = fleetData.length;

  const counts = {
    'Installed': 0,
    'Not Installed': 0,
    'Not Applicable': 0,
    'In Progress': 0
  };

  fleetData.forEach(r => {
    const raw = (r['NEXT Cabin'] || '').trim();
    if (raw === 'Installed') counts['Installed']++;
    else if (raw === 'Not Installed') counts['Not Installed']++;
    else if (raw === 'In Progress') counts['In Progress']++;
    else counts['Not Applicable']++; // default + backwards compatibility
  });

  container.innerHTML = `
    <table class="breakdown-table">
      <thead>
        <tr>
          <th>Status</th>
          <th class="numeric">Count</th>
          <th class="numeric">% of Fleet</th>
        </tr>
      </thead>
      <tbody>
        ${Object.entries(counts)
          .map(([name, count]) => {
            const pct = total ? ((count / total) * 100).toFixed(2) : '0.00';
            return `
              <tr>
                <td>${name}</td>
                <td class="numeric">${count}</td>
                <td class="numeric">${pct}%</td>
              </tr>
            `;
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

  // Chart.js pie
  const ctx = canvas.getContext('2d');

  new Chart(ctx, {
    type: 'pie',
    data: {
      labels: Object.keys(counts),
      datasets: [{
        data: Object.values(counts),
        backgroundColor: [
          '#16a34a', // Installed
          '#6b7280', // Not Installed
          '#A3A3A4', // Not Applicable
          '#FFA500', // In Progress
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

// --- Build NEXT Installed vs Total (Eligible Only) by Aircraft Type ---
function buildNextByType() {
  const container = document.getElementById('next-by-type');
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
          <th class="numeric">NEXT Installed</th>
          <th class="numeric">Eligible Total</th>
          <th class="numeric">% Installed</th>
        </tr>
      </thead>
      <tbody>
  `;

  summaryConfig.forEach(({ key, label }) => {
    const rows = groups[key];
    if (!rows || rows.length === 0) return;

    let installed = 0;
    let eligible = 0;

    rows.forEach(r => {
      const raw = (r['NEXT Cabin'] || '').trim();

      if (raw !== 'Not Applicable') eligible++;
      if (raw === 'Installed') installed++;
    });

    // Entire type not eligible
    if (eligible === 0) {
      html += `
        <tr>
          <td>${label}</td>
          <td class="numeric">0</td>
          <td class="numeric">0</td>
          <td class="numeric">N/A</td>
        </tr>
      `;
      return;
    }

    const pct = ((installed / eligible) * 100).toFixed(2);

    html += `
      <tr>
        <td>${label}</td>
        <td class="numeric">${installed}</td>
        <td class="numeric">${eligible}</td>
        <td class="numeric">${pct}%</td>
      </tr>
    `;
  });

  // Fleet-wide totals (eligible only)
  let installedTotal = 0;
  let eligibleTotal = 0;

  fleetData.forEach(r => {
    const raw = (r['NEXT Cabin'] || '').trim();
    if (raw !== 'Not Applicable') eligibleTotal++;
    if (raw === 'Installed') installedTotal++;
  });

  const pctFleet =
    eligibleTotal > 0
      ? ((installedTotal / eligibleTotal) * 100).toFixed(2)
      : '0.00';

  html += `
      </tbody>
      <tfoot>
        <tr class="breakdown-total-row">
          <td><strong>TOTAL ELIGIBLE FLEET</strong></td>
          <td class="numeric"><strong>${installedTotal}</strong></td>
          <td class="numeric"><strong>${eligibleTotal}</strong></td>
          <td class="numeric"><strong>${pctFleet}%</strong></td>
        </tr>
      </tfoot>
    </table>
  `;

  container.innerHTML = html;
}

// --- Initialize Page ---
function initializePage() {
  setFooterYear();
  buildNextDistribution();
  buildNextByType();
}

// --- Load fleet data and build ---
loadFleetData()
  .then(() => initializePage())
  .catch(err => {
    console.error('Error loading fleet data for NEXT Tracking:', err);
  });