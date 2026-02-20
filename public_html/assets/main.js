// main.js

/* ============================================================
   IMPORTS
============================================================ */

// Import shared functionality
import { loadFleetData, fleetData, setFooterYear, setLastUpdated } from './shared.js';

// Dashboard mapping helpers
import { getSummaryKey, summaryConfig, nextEligibleKeys } from './mapping.js';

/* ============================================================
   DOM REFERENCES + BASE STATE
============================================================ */

// --- Basic DOM references (lookup page) ---
const yearSpan       = document.getElementById('year');
const searchBoxEl    = document.querySelector('.search-box');
const searchTypeEl   = document.getElementById('searchType');
const genericTypeEl  = document.getElementById('genericTypeSelect');
const variantEl      = document.getElementById('variantSelect');
const subVariantEl   = document.getElementById('subVariantSelect');
const searchInputEl  = document.getElementById('searchInput');
const messageEl      = document.getElementById('message');
const resultEl       = document.getElementById('result');

// Clear initial UI state (lookup only)
if (messageEl) messageEl.textContent = '';

// Detect mobile
const isMobile = window.matchMedia("(max-width: 600px)").matches;

/* ============================================================
   DASHBOARD DOM (home page)
============================================================ */
const dash = {
  kpi_activeAircraft: document.getElementById('kpi_activeAircraft'),
  kpi_fleetTypes: document.getElementById('kpi_fleetTypes'),
  kpi_evoBlue: document.getElementById('kpi_evoBlue'),
  kpi_starlink: document.getElementById('kpi_starlink'),

  chip_next: document.getElementById('chip_next'),
  chip_paint: document.getElementById('chip_paint'),
  chip_widebody: document.getElementById('chip_widebody'),

  kpi_totalFleet: document.getElementById('kpi_totalFleet'),
  kpi_narrowbody: document.getElementById('kpi_narrowbody'),
  kpi_widebody: document.getElementById('kpi_widebody'),
  kpi_nextProgress: document.getElementById('kpi_nextProgress'),
  kpi_starlinkProgress: document.getElementById('kpi_starlinkProgress'),

  hl_topType: document.getElementById('hl_topType'),
  hl_newestDelivery: document.getElementById('hl_newestDelivery'),
  hl_recentFirstFlight: document.getElementById('hl_recentFirstFlight'),
  hl_paintStatus: document.getElementById('hl_paintStatus'),

  recentFeed: document.getElementById('recentFeed')
};

const hasHomeDashboard =
  !!(dash.kpi_activeAircraft || dash.kpi_totalFleet || dash.hl_topType);

/* ============================================================
   DATE + AGE UTILITIES
============================================================ */

/* ============================================================================
   DATE NORMALIZATION
   Converts M/D/YY → MM/DD/YYYY using aviation pivot:
   If YY ≥ 70 → 19YY
   If YY < 70 → 20YY
============================================================================ */
function normalizeDate(dateStr) {
  if (!dateStr) return null;
  if (typeof dateStr !== "string") return null;

  const parts = dateStr.trim().split(/[\/\-]/);
  if (parts.length !== 3) return null;

  let m = parts[0].trim();
  let d = parts[1].trim();
  let y = parts[2].trim();

  if (!/^\d+$/.test(m) || !/^\d+$/.test(d) || !/^\d+$/.test(y)) return null;

  m = parseInt(m, 10);
  d = parseInt(d, 10);
  y = parseInt(y, 10);

  const fullYear = (y >= 70 ? 1900 + y : 2000 + y);

  const mm = String(m).padStart(2, "0");
  const dd = String(d).padStart(2, "0");

  return mm + "/" + dd + "/" + fullYear;
}

/**
 * Parse M/D/YY into a Date (via normalizeDate)
 */
function parseFleetDate(dateStr) {
  const norm = normalizeDate(dateStr);
  if (!norm) return null;
  const dt = new Date(norm);
  if (isNaN(dt)) return null;
  return dt;
}

/* ============================================================================
   AGE CALCULATOR — TRUE DECIMAL YEARS
============================================================================ */
function computeAircraftAge(firstFlightStr) {
  if (!firstFlightStr) return null;

  const normalized = normalizeDate(firstFlightStr);
  if (!normalized) return null;

  const parsed = new Date(normalized);
  if (isNaN(parsed)) return null;

  const now = new Date();
  const diffMs = now - parsed;
  if (diffMs < 0) return null;

  const diffDays = diffMs / 86400000;
  const yearsDecimal = diffDays / 365.25;

  return yearsDecimal.toFixed(1) + " years";
}

/* ============================================================
   DASHBOARD NORMALIZERS
============================================================ */
function normStr(v) {
  return (v == null ? '' : String(v)).trim();
}

function isStarlinkInstalled(v) {
  const s = normStr(v).toLowerCase();
  if (!s) return false;
  if (s.includes('not installed')) return false;
  if (s.includes('installed')) return true;
  if (s === 'yes' || s === 'y' || s === 'true') return true;
  if (s.includes('complete')) return true;
  return false;
}

function normalizeLivery(raw) {
  const v = normStr(raw).replace(/\s+/g, ' ').toLowerCase();
  if (!v) return '';
  if (v.includes('evo blue')) return 'Evo Blue';
  if (v.includes('continental')) return 'Continental Globe';
  if (v.includes('in progress')) return 'In Progress';
  return 'Other';
}

function normalizeNext(raw) {
  const v = normStr(raw).toLowerCase();
  if (!v) return 'Unknown';
  if (v.includes('installed') || v.includes('complete') || v.includes('done') || v === 'yes') return 'Complete';
  if (v.includes('progress') || v.includes('pending') || v.includes('scheduled')) return 'In Progress';
  if (v === 'no') return 'No';
  return 'Other';
}

function getSummaryLabelForKey(key) {
  if (!key) return null;
  for (let i = 0; i < summaryConfig.length; i++) {
    if (summaryConfig[i].key === key) return summaryConfig[i].label;
  }
  return null;
}

/* ============================================================
   DASHBOARD POPULATION (home page)
============================================================ */
function populateHomeDashboard() {
  if (!hasHomeDashboard) return;
  if (!fleetData || !fleetData.length) return;

  const total = fleetData.length;

  const widebodyBases = new Set(['747','767','777','787','A330','A340','A350','A380']);
  let widebody = 0;
  let narrowbody = 0;

  const typeCount = new Map();

  const liveryCount = new Map();
  liveryCount.set('Evo Blue', 0);
  liveryCount.set('Continental Globe', 0);
  liveryCount.set('In Progress', 0);
  liveryCount.set('Other', 0);

  let starlinkInstalled = 0;

  let nextEligible = 0;
  let nextComplete = 0;
  let nextInProgress = 0;

  let newestDelivery = null;
  let newestDeliveryRow = null;
  let recentFirstFlight = null;
  let recentFirstFlightRow = null;

  for (let i = 0; i < fleetData.length; i++) {
    const r = fleetData[i];
    const aircraftType = normStr(r['Aircraft Type']);
    const base = aircraftType ? aircraftType.split(/[\s\-]+/)[0] : '';

    const isWB = widebodyBases.has(base.toUpperCase());
    if (isWB) widebody++;
    else narrowbody++;

    const key = getSummaryKey(aircraftType);
    const mappedLabel = getSummaryLabelForKey(key);
    const label = mappedLabel || (base ? base : 'Unknown');

    typeCount.set(label, (typeCount.get(label) || 0) + 1);

    const liv = normalizeLivery(r['Livery']);
    liveryCount.set(liv, (liveryCount.get(liv) || 0) + 1);

    if (isStarlinkInstalled(r['Starlink'])) starlinkInstalled++;

    if (key && nextEligibleKeys.has(key)) {
      nextEligible++;
      const nextStatus = normalizeNext(r['NEXT Cabin']);
      if (nextStatus === 'Complete') nextComplete++;
      else if (nextStatus === 'In Progress') nextInProgress++;
    }

    const del = parseFleetDate(r['Delivery Date']);
    if (del && (!newestDelivery || del > newestDelivery)) {
      newestDelivery = del;
      newestDeliveryRow = r;
    }

    const ff = parseFleetDate(r['First Flight']);
    if (ff && (!recentFirstFlight || ff > recentFirstFlight)) {
      recentFirstFlight = ff;
      recentFirstFlightRow = r;
    }
  }

  let topType = '—';
  let topTypeCount = 0;
  typeCount.forEach((count, label) => {
    if (count > topTypeCount) {
      topTypeCount = count;
      topType = label;
    }
  });

  const evo = liveryCount.get('Evo Blue') || 0;
  const inprog = liveryCount.get('In Progress') || 0;
  const globe = liveryCount.get('Continental Globe') || 0;

  const fmtNum = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : '—');
  const fmtDate = (dt) =>
    dt
      ? dt.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
      : '—';

  // Snapshot minis
  if (dash.kpi_activeAircraft) dash.kpi_activeAircraft.textContent = fmtNum(total);
  if (dash.kpi_fleetTypes) dash.kpi_fleetTypes.textContent = fmtNum(typeCount.size);
  if (dash.kpi_evoBlue) dash.kpi_evoBlue.textContent = fmtNum(evo);
  if (dash.kpi_starlink) dash.kpi_starlink.textContent = fmtNum(starlinkInstalled);

  // Chips
  if (dash.chip_next) {
    const pct = nextEligible ? Math.round((nextComplete / nextEligible) * 100) : 0;
    dash.chip_next.textContent = "NEXT: " + fmtNum(nextComplete) + "/" + fmtNum(nextEligible) + " (" + pct + "%)";
  }
  if (dash.chip_paint) {
    dash.chip_paint.textContent = "Paint: Evo " + fmtNum(evo) + " • Globe " + fmtNum(globe) + " • In prog " + fmtNum(inprog);
  }
  if (dash.chip_widebody) {
    dash.chip_widebody.textContent = "Widebody: " + fmtNum(widebody) + " • Narrow: " + fmtNum(narrowbody);
  }

  // KPI cards
  if (dash.kpi_totalFleet) dash.kpi_totalFleet.textContent = fmtNum(total);
  if (dash.kpi_narrowbody) dash.kpi_narrowbody.textContent = fmtNum(narrowbody);
  if (dash.kpi_widebody) dash.kpi_widebody.textContent = fmtNum(widebody);

  if (dash.kpi_nextProgress) {
    dash.kpi_nextProgress.textContent = fmtNum(nextComplete) + "/" + fmtNum(nextEligible);
  }

  if (dash.kpi_starlinkProgress) {
    dash.kpi_starlinkProgress.textContent = fmtNum(starlinkInstalled) + "/" + fmtNum(total);
  }

  // Highlights
  if (dash.hl_topType) dash.hl_topType.textContent = topType + " (" + fmtNum(topTypeCount) + ")";

  if (dash.hl_newestDelivery) {
    const reg = newestDeliveryRow ? normStr(newestDeliveryRow['Registration']) : '';
    dash.hl_newestDelivery.textContent = newestDelivery ? (reg || '—') + " • " + fmtDate(newestDelivery) : '—';
  }

  if (dash.hl_recentFirstFlight) {
    const reg = recentFirstFlightRow ? normStr(recentFirstFlightRow['Registration']) : '';
    dash.hl_recentFirstFlight.textContent = recentFirstFlight ? (reg || '—') + " • " + fmtDate(recentFirstFlight) : '—';
  }

  if (dash.hl_paintStatus) {
    const pctEvo = total ? ((evo / total) * 100).toFixed(1) : '0.0';
    dash.hl_paintStatus.textContent = "Evo Blue: " + fmtNum(evo) + " (" + pctEvo + "%) • In Progress: " + fmtNum(inprog);
  }
}

/* ============================================================
   URL PARAM HANDLING (lookup)
============================================================ */

function handleUrlParams() {
  if (!searchTypeEl || !searchInputEl) return;

  const params = new URLSearchParams(window.location.search);
  const regParam  = params.get('reg');
  const fleetParam = params.get('fleet');

  if (regParam) {
    searchTypeEl.value = 'registration';
    searchTypeEl.dispatchEvent(new Event('change'));
    searchInputEl.value = regParam;
    doSearch();
  }

  if (fleetParam) {
    searchTypeEl.value = 'fleet';
    searchTypeEl.dispatchEvent(new Event('change'));
    searchInputEl.value = fleetParam;
    doSearch();
  }
}

/* ============================================================
   DROPDOWN BUILDERS (lookup)
============================================================ */

function initAircraftTypeDropdowns() {
  if (!genericTypeEl) return;

  const baseTypes = Array.from(new Set(
    fleetData
      .map(r => (r['Aircraft Type'] || '').trim())
      .filter(s => s)
      .map(s => s.split(/[\s\-]+/)[0])
  ));

  baseTypes.sort((a, b) => {
    const aIsAirbus = /^A3/i.test(a);
    const bIsAirbus = /^A3/i.test(b);
    if (aIsAirbus !== bIsAirbus) return aIsAirbus ? -1 : 1;
    return a.localeCompare(b);
  });

  baseTypes.forEach(bt => {
    const opt = document.createElement('option');
    opt.value = bt;
    opt.textContent = bt;
    genericTypeEl.appendChild(opt);
  });
}

/* ============================================================
   LAYOUT HELPERS (lookup)
============================================================ */

function updateSearchBoxWidth() {
  if (!searchBoxEl || !searchTypeEl) return;

  const isMobileNow = window.matchMedia("(max-width: 600px)").matches;

  if (isMobileNow) {
    searchBoxEl.classList.remove('full-width');
    return;
  }

  const isAtype = searchTypeEl.value === 'atype';
  const baseShown       = genericTypeEl && genericTypeEl.style.display !== 'none';
  const variantShown    = variantEl && variantEl.style.display !== 'none';
  const subVariantShown = subVariantEl && subVariantEl.style.display !== 'none';

  if (isAtype && baseShown && variantShown && subVariantShown) {
    searchBoxEl.classList.add('full-width');
  } else {
    searchBoxEl.classList.remove('full-width');
  }
}

/* ============================================================
   TYPE → VARIANT / SUBVARIANT LOGIC (lookup)
============================================================ */

function computeVariantFromSubtype(base, fullType) {
  const full = (fullType || '').trim();
  if (!full.startsWith(base)) return full;

  const rest = full.slice(base.length).trim();

  if (base === '737') {
    if (/max/i.test(full)) {
      if (/8/.test(full)) return '737 MAX 8';
      if (/9/.test(full)) return '737 MAX 9';
    }
    const match737 = rest.match(/-([0-9A-Z]{3})/);
    if (match737) {
      const c = match737[1][0];
      if (c === '7') return '737-700';
      if (c === '8') return '737-800';
      if (c === '9') return '737-900';
    }
    return full;
  }

  if (base === '757') {
    const match757 = rest.match(/-([0-9A-Z]{3})/);
    if (match757) {
      const c = match757[1][0];
      if (c === '2') return '757-200';
      if (c === '3') return '757-300';
    }
    return full;
  }

  if (base === '767') {
    const match767 = rest.match(/-([0-9A-Z]{3})/);
    if (match767) {
      const c = match767[1][0];
      if (c === '3') return '767-300';
      if (c === '4') return '767-400';
    }
    return full;
  }

  if (base === '777') {
    const match777 = rest.match(/-([0-9A-Z]{3})/);
    if (match777) {
      const c = match777[1][0];
      if (c === '2') return '777-200';
      if (c === '3') return '777-300';
    }
    return full;
  }

  if (base === '787') {
    const match787 = rest.match(/-(\d+)/);
    if (match787) {
      const digits = match787[1];
      if (digits.startsWith('10')) return '787-10 Dreamliner';
      if (digits.startsWith('8'))  return '787-8 Dreamliner';
      if (digits.startsWith('9'))  return '787-9 Dreamliner';
    }
    return full;
  }

  const matchDefault = rest.match(/-(\d{3})/);
  if (!matchDefault) return full;

  const digits = matchDefault[1];
  const variantDigits = digits[0] + '00';
  return base + '-' + variantDigits;
}

function buildVariantsForBase(base) {
  if (!variantEl || !subVariantEl) return;

  variantEl.innerHTML    = '<option value="">-- Variant (optional) --</option>';
  subVariantEl.innerHTML = '<option value="">-- Subvariant (optional) --</option>';
  subVariantEl.style.display = 'none';

  if (!base) {
    variantEl.style.display = 'inline-block';
    updateSearchBoxWidth();
    return;
  }

  const allTypesForBase = fleetData
    .map(r => r['Aircraft Type'] || '')
    .filter(ft => ft.split(/[\s\-]+/)[0] === base);

  const hasVariant = (variantName) =>
    allTypesForBase.some(ft => computeVariantFromSubtype(base, ft) === variantName);

  let variants = [];

  if (base === '737') {
    const desired = ['737-700', '737-800', '737-900', '737 MAX 8', '737 MAX 9'];
    variants = desired.filter(hasVariant);
  } else if (base === '757') {
    variants = ['757-200', '757-300'].filter(hasVariant);
  } else if (base === '767') {
    variants = ['767-300', '767-400'].filter(hasVariant);
  } else if (base === '777') {
    variants = ['777-200', '777-300'].filter(hasVariant);
  } else if (base === '787') {
    variants = ['787-8 Dreamliner', '787-9 Dreamliner', '787-10 Dreamliner'].filter(hasVariant);
  } else {
    const set = new Set();
    allTypesForBase.forEach(full => {
      set.add(computeVariantFromSubtype(base, full));
    });
    variants = Array.from(set).sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
  }

  variants.forEach(v => {
    const opt = document.createElement('option');
    opt.value = v;
    opt.textContent = v;
    variantEl.appendChild(opt);
  });

  variantEl.style.display = 'inline-block';
  updateSearchBoxWidth();
}

function buildSubVariantsForVariant(base, variant) {
  if (!subVariantEl) return;

  subVariantEl.innerHTML = '<option value="">-- Subvariant (optional) --</option>';
  subVariantEl.style.display = 'none';

  if (!base || !variant) {
    updateSearchBoxWidth();
    return;
  }

  const noSubVariants = [
    '737 MAX 8',
    '737 MAX 9',
    '787-8 Dreamliner',
    '787-9 Dreamliner',
    '787-10 Dreamliner'
  ];
  if (noSubVariants.includes(variant)) {
    updateSearchBoxWidth();
    return;
  }

  let subtypes = Array.from(new Set(
    fleetData
      .map(r => r['Aircraft Type'] || '')
      .filter(ft => {
        const full = ft.trim();
        const baseMatch = full.split(/[\s\-]+/)[0] === base;
        return baseMatch && computeVariantFromSubtype(base, full) === variant;
      })
  )).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  function reorder(desired) {
    const ordered = [];
    desired.forEach(d => { if (subtypes.includes(d)) ordered.push(d); });
    subtypes.forEach(st => { if (!ordered.includes(st)) ordered.push(st); });
    subtypes = ordered;
  }

  if (base === '737' && variant === '737-700') reorder(['737-724', '737-71Q', '737-7V3']);
  if (base === '757' && variant === '757-300') reorder(['757-324(WL)', '757-33N(WL)']);
  if (base === '767' && variant === '767-300') reorder(['767-322ER(WL)', '767-3CBER(WL)']);

  subtypes.forEach(st => {
    const opt = document.createElement('option');
    opt.value = st;
    opt.textContent = st;
    subVariantEl.appendChild(opt);
  });

  if (subtypes.length > 0) subVariantEl.style.display = 'inline-block';

  updateSearchBoxWidth();
}

/* ============================================================
   SEARCH (lookup)
============================================================ */

function doSearch() {
  if (!messageEl || !resultEl || !searchTypeEl) return;

  resultEl.innerHTML = '';
  messageEl.textContent = '';

  if (!fleetData || !fleetData.length) {
    messageEl.textContent = 'Fleet data is not available.';
    return;
  }

  const mode = searchTypeEl.value;
  let matches = [];

  if (mode === 'registration') {
    let input = searchInputEl.value.trim().toUpperCase();
    if (!input) {
      messageEl.textContent = 'Please enter the registration of the aircraft you wish to search.';
      return;
    }

    const candidates = new Set();
    candidates.add(input);
    if (!input.startsWith('N')) candidates.add('N' + input);

    matches = fleetData.filter((r) => {
      const reg = String(r['Registration'] || '').trim().toUpperCase();
      return candidates.has(reg);
    });
  }

  else if (mode === 'fleet') {
    let input = searchInputEl.value.trim();
    if (!input) {
      messageEl.textContent = 'Please enter the fleet number of the aircraft you wish to search.';
      return;
    }

    if (/^\d{3}$/.test(input)) input = input.padStart(4, '0');

    matches = fleetData.filter((r) => String(r['Fleet Number'] || '') === input);
  }

  else if (mode === 'atype') {
    const base       = genericTypeEl.value;
    const variant    = variantEl.value;
    const subVariant = subVariantEl.value;

    if (!base) {
      messageEl.textContent = 'Please select an aircraft type.';
      return;
    }

    if (subVariant) {
      matches = fleetData.filter((r) => (r['Aircraft Type'] || '').trim() === subVariant.trim());
    } else if (variant) {
      matches = fleetData.filter((r) => {
        const full = (r['Aircraft Type'] || '').trim();
        const parts = full.split(/[\s\-]+/);
        if (parts[0] !== base) return false;
        return computeVariantFromSubtype(base, full) === variant;
      });
    } else {
      matches = fleetData.filter((r) => {
        const full = (r['Aircraft Type'] || '').trim();
        return full.split(/[\s\-]+/)[0] === base;
      });
    }
  }

  if (!matches.length) {
    messageEl.textContent = 'No aircraft found matching your criteria.';
    return;
  }

  messageEl.textContent = `Found ${matches.length} result(s).`;

  matches.forEach(match => {
    const card = document.createElement('div');
    card.className = 'result-card';

    const header = document.createElement('div');
    header.className = 'result-header';
    header.innerHTML = `
      <h3>${match['Registration'] || ''}</h3>
      <span>${match['Aircraft Type'] || ''}</span>
    `;
    card.appendChild(header);

    const delDate = normalizeDate(match['Delivery Date']);
    const ffDate  = normalizeDate(match['First Flight']);
    const ageVal  = computeAircraftAge(match['First Flight']);

    const col1 = [
      ['Registration',      match['Registration']],
      ['Test Registration', match['Test Registration']],
      ['Fleet Number',      match['Fleet Number']],
      ['MSN',               match['MSN']],
    ];

    const col2 = [
      ['Aircraft Type',            match['Aircraft Type']],
      ['Engine Type',              match['Engine Type']],
      ['Rated Thrust (per engine)', match['Rated Thrust (per engine)']],
      ['Wingspan',                 match['Wingspan']],
    ];

    const col3 = [
      ['Configuration', match['Configuration']],
      ['NEXT Cabin',     match['NEXT Cabin']],
      ['Starlink',       match['Starlink']],
      ['Livery',         match['Livery']],
    ];

    const col4 = [
      ['Production Site', match['Production Site']],
      ['Delivery Date', delDate],
      ['First Flight',  ffDate],
      ['Age',           ageVal],
    ];

    const grid = document.createElement('div');
    grid.className = 'result-grid';

    function buildColumn(items) {
      const col = document.createElement('div');
      col.className = 'result-col';

      items.forEach(([label, value]) => {
        const safeValue = value && String(value).trim() !== '' ? value : '-';

        const block = document.createElement('div');
        block.className = 'field-block';
        block.innerHTML = `
          <div class="field-label">${label}</div>
          <div class="field-value">${safeValue}</div>
        `;
        col.appendChild(block);
      });

      return col;
    }

    grid.appendChild(buildColumn(col1));
    grid.appendChild(buildColumn(col2));
    grid.appendChild(buildColumn(col3));
    grid.appendChild(buildColumn(col4));

    card.appendChild(grid);
    resultEl.appendChild(card);
  });
}

/* ============================================================
   EVENT LISTENERS (lookup) — DOM SAFE
============================================================ */

if (searchTypeEl && genericTypeEl && variantEl && subVariantEl && searchInputEl) {
  searchTypeEl.addEventListener('change', () => {
    if (!messageEl || !resultEl) return;

    messageEl.textContent = '';
    resultEl.innerHTML = '';

    genericTypeEl.style.display = 'none';
    variantEl.style.display     = 'none';
    subVariantEl.style.display  = 'none';
    searchInputEl.style.display = 'inline-block';

    searchInputEl.value = '';
    searchInputEl.placeholder = '';

    genericTypeEl.value = '';
    variantEl.innerHTML = '<option value="">-- Variant (optional) --</option>';
    subVariantEl.innerHTML = '<option value="">-- Subvariant (optional) --</option>';

    if (searchTypeEl.value === 'atype') {
      genericTypeEl.style.display = 'inline-block';
      variantEl.style.display     = 'inline-block';
      searchInputEl.style.display = 'none';
    } else if (searchTypeEl.value === 'registration') {
      searchInputEl.placeholder = 'e.g. N801UA';
    } else if (searchTypeEl.value === 'fleet') {
      searchInputEl.placeholder = 'e.g. 1001';
    }

    updateSearchBoxWidth();
  });

  genericTypeEl.addEventListener('change', () => {
    buildVariantsForBase(genericTypeEl.value);
  });

  variantEl.addEventListener('change', () => {
    const base    = genericTypeEl.value;
    const variant = variantEl.value;

    if (!variant) {
      subVariantEl.innerHTML = '<option value="">-- Subvariant (optional) --</option>';
      subVariantEl.style.display = 'none';
      updateSearchBoxWidth();
      return;
    }

    buildSubVariantsForVariant(base, variant);
  });

  const searchButtonEl = document.getElementById('searchButton');
  if (searchButtonEl) {
    searchButtonEl.addEventListener('click', doSearch);
  }

  searchInputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') doSearch();
  });
}

/* ============================================================
   INIT
============================================================ */
setFooterYear();
setLastUpdated();

loadFleetData()
  .then(() => {
    // Dashboard should NEVER block init
    try {
      populateHomeDashboard();
    } catch (e) {
      console.error('Dashboard render failed:', e);
    }

    // Lookup init only where lookup DOM exists
    if (genericTypeEl && searchTypeEl && variantEl && subVariantEl) {
      initAircraftTypeDropdowns();
      updateSearchBoxWidth();
      handleUrlParams();
    }
  })
  .catch(err => {
    console.error('Error loading fleet data', err);
  });

/* ============================================================
   Donate Popup Logic (per tab session: 15s then every 5 min)
============================================================ */
(function () {
  const FIRST_DELAY_MS = 15000;
  const REPEAT_EVERY_MS = 5 * 60 * 1000;

  const SESSION_FIRST_SHOWN = 'ufl_donate_first_shown';
  const SESSION_REPEAT_STARTED = 'ufl_donate_repeat_started';

  const overlay = document.getElementById('donate-overlay');
  if (!overlay) return;

  const closeBtn = overlay.querySelector('.donate-close');

  const hide = () => {
    overlay.hidden = true;
    overlay.setAttribute('hidden', '');
  };

  const show = () => {
    overlay.hidden = false;
    overlay.removeAttribute('hidden');
  };

  hide();

  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      hide();
    });
  }

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) hide();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !overlay.hidden) hide();
  });

  const safeShow = () => {
    if (!overlay.hidden) return;
    show();
  };

  if (!sessionStorage.getItem(SESSION_FIRST_SHOWN)) {
    setTimeout(() => {
      safeShow();
      sessionStorage.setItem(SESSION_FIRST_SHOWN, 'true');
    }, FIRST_DELAY_MS);
  }

  if (!sessionStorage.getItem(SESSION_REPEAT_STARTED)) {
    sessionStorage.setItem(SESSION_REPEAT_STARTED, 'true');

    setTimeout(() => {
      setInterval(() => {
        safeShow();
      }, REPEAT_EVERY_MS);
    }, FIRST_DELAY_MS);
  }
})();