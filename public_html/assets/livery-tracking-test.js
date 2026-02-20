// assets/livery-tracking-test.js
// Livery Tracking Test Page — Uses canonical mapping from mapping.js
// Sorting behavior intentionally mirrors main.js logic.
// DO NOT modify shared.js or mapping.js.

/* ============================================================
   IMPORTS
============================================================ */
import {
  loadFleetData,
  fleetData,
  setFooterYear,
  computeAircraftAge,
} from './shared.js';
import { getSummaryKey, summaryConfig } from './mapping.js';

/* ============================================================
   LIVERY NORMALIZATION
============================================================ */
function normalizeLivery(raw) {
  const v = (raw || '')
    .toString()
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  if (v.includes('continental globe')) return 'Continental Globe';
  if (v.includes('evo blue')) return 'Evo Blue';
  if (v.includes('in progress')) return 'In Progress';

  return 'Other';
}

function isEvoBlue(raw) {
  return normalizeLivery(raw) === 'Evo Blue';
}

/* ============================================================
   FIELD ACCESS (fleet.json schema)
============================================================ */
function getRegistration(row) {
  return (row?.['Registration'] || '').toString().trim();
}

function getAircraftType(row) {
  return (row?.['Aircraft Type'] || 'Unknown').toString().trim();
}

function getLivery(row) {
  return (row?.['Livery'] || '').toString().trim();
}

/* ============================================================
   ESCAPE + FORMAT
============================================================ */
function escapeHtml(s) {
  return (s || '')
    .toString()
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

/* ✅ FIX: always show two decimal places */
function formatPct(n) {
  const v = Number.isFinite(n) ? n : 0;
  return `${v.toFixed(2)}%`;
}

/* ============================================================
   LABELS (manufacturer included from mapping.js)
============================================================ */
const summaryLabelByKey = new Map(
  summaryConfig.map(({ key, label }) => [key, (label || '').trim()])
);

/* ============================================================
   REGISTRATION SORT HELPERS
============================================================ */
function regSortKey(reg) {
  const r = (reg || '').toString().trim().toUpperCase();
  const m = r.match(/^([A-Z]+)?(\d+)([A-Z]*)$/);
  if (!m) {
    return { prefix: r, num: Number.MAX_SAFE_INTEGER, suffix: '' };
  }

  return {
    prefix: m[1] || '',
    num: parseInt(m[2], 10),
    suffix: m[3] || '',
  };
}

function compareRegistrations(aReg, bReg) {
  const A = regSortKey(aReg);
  const B = regSortKey(bReg);

  if (A.prefix !== B.prefix) return A.prefix.localeCompare(B.prefix);
  if (A.num !== B.num) return A.num - B.num;
  return A.suffix.localeCompare(B.suffix);
}

/**
 * A320-specific rule:
 * Sort by last 3 digits first (901 < 902),
 * then full numeric, then suffix.
 */
function compareRegistrationsLast3(aReg, bReg) {
  const A = regSortKey(aReg);
  const B = regSortKey(bReg);

  if (A.prefix !== B.prefix) return A.prefix.localeCompare(B.prefix);

  const aLast3 = A.num % 1000;
  const bLast3 = B.num % 1000;

  if (aLast3 !== bLast3) return aLast3 - bLast3;
  if (A.num !== B.num) return A.num - B.num;

  return A.suffix.localeCompare(B.suffix);
}

/* ============================================================
   SORT RULES PER SUMMARY KEY
   (Everything else preserves fleet.json order)
============================================================ */
function sortAircraftForKey(key, aircraft) {
  if (key === 'a319-100') {
    return [...aircraft].sort((a, b) => compareRegistrations(a.reg, b.reg));
  }

  if (key === 'a320-200') {
    return [...aircraft].sort((a, b) =>
      compareRegistrationsLast3(a.reg, b.reg)
    );
  }

  return aircraft;
}

/* ============================================================
   DETAILS MODAL (POPUP CARD)
============================================================ */
let detailsModalEl = null;
let detailsModalContentEl = null;

function ensureDetailsModal() {
  if (detailsModalEl) return;

  const modal = document.createElement('div');
  modal.className = 'ufl-modal';
  modal.setAttribute('aria-hidden', 'true');

  modal.innerHTML = `
    <div class="ufl-modal-backdrop" data-modal-close="true"></div>
    <div class="ufl-modal-dialog" role="dialog" aria-modal="true" aria-label="Aircraft details">
      <button class="ufl-modal-close" type="button" aria-label="Close" data-modal-close="true">×</button>
      <div class="ufl-modal-content"></div>
    </div>
  `;

  document.body.appendChild(modal);

  detailsModalEl = modal;
  detailsModalContentEl = modal.querySelector('.ufl-modal-content');

  // Close: clicking backdrop or close button
  modal.addEventListener('click', (e) => {
    const t = e.target;
    if (t && t.getAttribute && t.getAttribute('data-modal-close') === 'true') {
      closeDetailsModal();
    }
  });

  // Close: ESC
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && detailsModalEl?.classList.contains('is-open')) {
      closeDetailsModal();
    }
  });
}

function openDetailsModal(html) {
  ensureDetailsModal();
  detailsModalContentEl.innerHTML = html;

  // no scroll-lock: user can scroll page behind the modal
  detailsModalEl.classList.add('is-open');
  detailsModalEl.setAttribute('aria-hidden', 'false');
}

function closeDetailsModal() {
  if (!detailsModalEl) return;
  detailsModalEl.classList.remove('is-open');
  detailsModalEl.setAttribute('aria-hidden', 'true');
  if (detailsModalContentEl) detailsModalContentEl.innerHTML = '';
}

function val(row, key) {
  const v = row?.[key];
  const s = (v ?? '').toString().trim();
  return s.length ? s : '—';
}

/**
 * Popup card content:
 * Uses your fleet.json keys (and computeAircraftAge for First Flight).
 *
 * CHANGES REQUESTED:
 * - Remove "• Fleet [NUMBER]" from subtitle (still show fleet number as its own KV).
 * - Remove EIS fields.
 */
function buildAircraftDetailsHtml(row) {
  const reg = val(row, 'Registration');
  const fleetNo = val(row, 'Fleet Number');
  const type = val(row, 'Aircraft Type');
  const msn = val(row, 'MSN');
  const engine = val(row, 'Engine Type');
  const cfg = val(row, 'Configuration');
  const nextCabin = val(row, 'NEXT Cabin');
  const starlink = val(row, 'Starlink');
  const livery = val(row, 'Livery');
  const prod = val(row, 'Production Site');
  const wingspan = val(row, 'Wingspan');
  const thrust = val(row, 'Rated Thrust (per engine)');
  const deliveryDate = val(row, 'Delivery Date');
  const firstFlight = val(row, 'First Flight');
  const remarks = val(row, 'Remarks');

  const age = computeAircraftAge(firstFlight === '—' ? null : firstFlight) || '—';

  return `
    <div class="ufl-detail-card">
      <div class="ufl-detail-header">
        <div class="ufl-detail-title">${escapeHtml(reg)}</div>
        <div class="ufl-detail-sub">${escapeHtml(type)}</div>
      </div>

      <div class="ufl-detail-grid">
        <div class="ufl-kv"><div class="k">Aircraft Type</div><div class="v">${escapeHtml(type)}</div></div>
        <div class="ufl-kv"><div class="k">Fleet Number</div><div class="v">${escapeHtml(fleetNo)}</div></div>

        <div class="ufl-kv"><div class="k">MSN</div><div class="v">${escapeHtml(msn)}</div></div>
        <div class="ufl-kv"><div class="k">Engine Type</div><div class="v">${escapeHtml(engine)}</div></div>

        <div class="ufl-kv"><div class="k">Configuration</div><div class="v">${escapeHtml(cfg)}</div></div>
        <div class="ufl-kv"><div class="k">Livery</div><div class="v">${escapeHtml(livery)}</div></div>

        <div class="ufl-kv"><div class="k">NEXT Cabin</div><div class="v">${escapeHtml(nextCabin)}</div></div>
        <div class="ufl-kv"><div class="k">Starlink</div><div class="v">${escapeHtml(starlink)}</div></div>

        <div class="ufl-kv"><div class="k">Delivery Date</div><div class="v">${escapeHtml(deliveryDate)}</div></div>
        <div class="ufl-kv"><div class="k">First Flight</div><div class="v">${escapeHtml(firstFlight)}</div></div>

        <div class="ufl-kv"><div class="k">Aircraft Age</div><div class="v">${escapeHtml(age)}</div></div>
        <div class="ufl-kv"><div class="k">Production Site</div><div class="v">${escapeHtml(prod)}</div></div>

        <div class="ufl-kv"><div class="k">Wingspan</div><div class="v">${escapeHtml(wingspan)}</div></div>
        <div class="ufl-kv"><div class="k">Rated Thrust</div><div class="v">${escapeHtml(thrust)}</div></div>
      </div>

      <div class="ufl-detail-remarks">
        <div class="k">Remarks</div>
        <div class="v">${escapeHtml(remarks)}</div>
      </div>
    </div>
  `;
}

function findAircraftByRegistration(reg) {
  const target = (reg || '').toString().trim().toUpperCase();
  if (!target) return null;

  for (const row of fleetData) {
    const r = getRegistration(row).toUpperCase();
    if (r === target) return row;
  }
  return null;
}

function bindRegPillInteractions(root) {
  if (!root) return;

  // Click
  root.addEventListener('click', (e) => {
    const pill = e.target?.closest?.('.reg-pill');
    if (!pill) return;

    const reg = pill.getAttribute('data-reg');
    const row = findAircraftByRegistration(reg);
    if (!row) return;

    openDetailsModal(buildAircraftDetailsHtml(row));
  });

  // Keyboard (Enter / Space)
  root.addEventListener('keydown', (e) => {
    const pill = e.target?.closest?.('.reg-pill');
    if (!pill) return;

    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const reg = pill.getAttribute('data-reg');
      const row = findAircraftByRegistration(reg);
      if (!row) return;

      openDetailsModal(buildAircraftDetailsHtml(row));
    }
  });
}

/* ============================================================
   RENDER HELPERS
============================================================ */
function renderRegGrid(aircraftList) {
  return `
    <div class="reg-grid">
      ${aircraftList
        .map((a) => {
          const classes = ['reg-pill', a.evo ? 'is-evo' : '']
            .filter(Boolean)
            .join(' ');
          const regEsc = escapeHtml(a.reg);
          return `
            <span
              class="${classes}"
              role="button"
              tabindex="0"
              data-reg="${regEsc}"
              aria-label="View details for ${regEsc}"
              title="Click for details"
            >${regEsc}</span>
          `;
        })
        .join('')}
    </div>
  `;
}

/* ============================================================
   LIVERY DISTRIBUTION (TABLE + PIE)
============================================================ */
let liveryChartInstance = null;

function buildLiveryDistribution() {
  const container = document.getElementById('livery-breakdown');
  const canvas = document.getElementById('liveryChart');
  if (!container || !canvas) return;

  const total = fleetData.length;

  const counts = {
    'Evo Blue': 0,
    'Continental Globe': 0,
    'In Progress': 0,
    'Other': 0,
  };

  for (const row of fleetData) {
    const key = normalizeLivery(getLivery(row));
    counts[key]++;
  }

  const rows = Object.entries(counts).sort((a, b) => b[1] - a[1]);

  container.innerHTML = `
    <table class="ufl-table">
      <thead>
        <tr>
          <th>Livery</th>
          <th class="num">Count</th>
          <th class="num">%</th>
        </tr>
      </thead>
      <tbody>
        ${rows
          .map(
            ([name, c]) => `
            <tr>
              <td>${escapeHtml(name)}</td>
              <td class="num">${c}</td>
              <td class="num">${formatPct(total ? (c / total) * 100 : 0)}</td>
            </tr>
          `
          )
          .join('')}
      </tbody>
    </table>
  `;

  const labels = rows.map((r) => r[0]);
  const data = rows.map((r) => r[1]);

  if (liveryChartInstance) liveryChartInstance.destroy();

  liveryChartInstance = new Chart(canvas.getContext('2d'), {
    type: 'pie',
    data: { labels, datasets: [{ data }] },
    options: { responsive: true },
  });
}

/* ============================================================
   PAINTED VS TOTAL BY SUMMARY KEY
============================================================ */
function buildPaintedByType() {
  const mount = document.getElementById('painted-by-type');
  if (!mount) return;

  const totalsPill = document.getElementById('totals-pill');
  const buckets = new Map();

  for (const row of fleetData) {
    const key = getSummaryKey(getAircraftType(row));
    if (!key) continue;

    const regRaw = getRegistration(row);
    if (!regRaw) continue;

    const reg = regRaw.toUpperCase();
    const evo = isEvoBlue(getLivery(row));

    if (!buckets.has(key)) {
      buckets.set(key, { total: 0, painted: 0, aircraft: [] });
    }

    const b = buckets.get(key);
    b.total++;
    if (evo) b.painted++;
    b.aircraft.push({ reg, evo });
  }

  const keysInOrder = summaryConfig
    .map((x) => x.key)
    .filter((k) => buckets.has(k));

  const grandTotal = keysInOrder.reduce(
    (sum, k) => sum + buckets.get(k).total,
    0
  );
  const grandPainted = keysInOrder.reduce(
    (sum, k) => sum + buckets.get(k).painted,
    0
  );
  const grandPct = grandTotal ? (grandPainted / grandTotal) * 100 : 0;

  if (totalsPill) {
    totalsPill.textContent = `${grandPainted}/${grandTotal} Evo Blue (${formatPct(
      grandPct
    )})`;
  }

  mount.innerHTML = keysInOrder
    .map((key) => {
      const b = buckets.get(key);
      const label = summaryLabelByKey.get(key) || key;
      const pct = b.total ? (b.painted / b.total) * 100 : 0;

      const sortedAircraft = sortAircraftForKey(key, b.aircraft);

      return `
        <details class="type-card">
          <summary>
            <span>${escapeHtml(label)}</span>
            <span class="type-meta">${b.painted}/${b.total} Evo Blue (${formatPct(
        pct
      )})</span>
          </summary>
          ${renderRegGrid(sortedAircraft)}
        </details>
      `;
    })
    .join('');

  // Bind interactions once the DOM is painted
  bindRegPillInteractions(mount);
}

/* ============================================================
   INIT
============================================================ */
async function init() {
  const fleetPill = document.getElementById('fleet-pill');

  try {
    await loadFleetData();
    setFooterYear();

    if (fleetPill) fleetPill.textContent = `Fleet loaded: ${fleetData.length}`;

    buildLiveryDistribution();
    buildPaintedByType();
  } catch (err) {
    console.error(err);
    if (fleetPill) fleetPill.textContent = 'Load error';
  }
}

init();