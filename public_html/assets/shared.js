// shared.js

// Shared fleet data array.
// Other modules can read this after loadFleetData() completes.
export let fleetData = [];

/**
 * Set the footer year in the <span id="year"> element.
 */
export function setFooterYear() {
  const yearSpan = document.getElementById('year');
  if (yearSpan) {
    yearSpan.textContent = new Date().getFullYear();
  }
}

/**
 * Load /fleet.json, normalize Fleet Number, and store it in fleetData.
 * Returns a Promise that resolves to the array.
 */
export function loadFleetData() {
  return fetch('/fleet.json')
    .then(r => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(json => {
      fleetData = json.map(r => {
        if (r['Fleet Number']) {
          let sn = String(r['Fleet Number']).trim();
          if (/^\d+$/.test(sn)) {
            r['Fleet Number'] = sn.padStart(4, '0');
          }
        }
        return r;
      });
      return fleetData;
    });
}

/**
 * Compute aircraft age (decimal years) from a First Flight date string.
 * Expected input format: M/D/YY or M/D/YYYY (same pivot logic as main.js).
 * Returns a string like "12.4 years", or null if invalid.
 */
export function computeAircraftAge(firstFlightStr) {
  if (!firstFlightStr) return null;
  if (typeof firstFlightStr !== "string") return null;

  const parts = firstFlightStr.trim().split(/[\/\-]/);
  if (parts.length !== 3) return null;

  let [m, d, y] = parts.map(p => p.trim());
  if (!/^\d+$/.test(m) || !/^\d+$/.test(d) || !/^\d+$/.test(y)) return null;

  m = parseInt(m, 10);
  d = parseInt(d, 10);
  y = parseInt(y, 10);

  // Aviation-style pivot: if YY >= 70 → 19YY, else 20YY
  if (y < 100) {
    y = (y >= 70 ? 1900 + y : 2000 + y);
  }

  const parsed = new Date(y, m - 1, d);
  if (isNaN(parsed)) return null;

  const now = new Date();
  const diffMs = now - parsed;
  if (diffMs < 0) return null;

  const diffDays = diffMs / 86400000;
  const yearsDecimal = diffDays / 365.25;

  return yearsDecimal.toFixed(1) + " years";
}

/**
 * Set "Last updated" UI.
 * Supports both:
 *  - legacy footer element: #last-updated
 *  - new home dashboard pill: #lastUpdated
 */
export function setLastUpdated() {
  const now = new Date();
  const formatted = now.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const legacy = document.getElementById('last-updated');
  if (legacy) {
    legacy.textContent = `Last updated on ${formatted}`;
  }

  const pill = document.getElementById('lastUpdated');
  if (pill) {
    pill.textContent = formatted;
  }
}