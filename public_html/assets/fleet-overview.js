// assets/fleet-overview.js
// -----------------------------------------------------------------------------
// Rebuilt Fleet Overview – One Large Table
// Compatible with main.js, shared.js, mapping.js, and fleet-overview.html
// -----------------------------------------------------------------------------

import { loadFleetData, fleetData, setFooterYear } from './shared.js';
import { getSummaryKey, summaryConfig } from './mapping.js';

/* ============================================================================
   INIT
============================================================================ */
document.addEventListener("DOMContentLoaded", () => {
  setFooterYear();

  loadFleetData()
    .then(() => {
      buildFleetOverviewTable();
    })
    .catch(err => {
      console.error("Error loading fleet data:", err);
      const meta = document.getElementById("fleet-meta");
      if (meta) meta.textContent = "Could not load fleet data.";
    });
});

/* ============================================================================
   MAIN TABLE BUILDER
============================================================================ */

function buildFleetOverviewTable() {
  const table = document.getElementById("fleetOverviewTable");
  const meta  = document.getElementById("fleet-meta");

  if (!table || !meta) {
    console.error("Fleet overview DOM nodes missing.");
    return;
  }

  const tbody = table.querySelector("tbody");
  tbody.innerHTML = "";

  const total = fleetData.length;

  // Build count map by variant key
  const counts = {};
  summaryConfig.forEach(cfg => {
    if (cfg && cfg.key) counts[cfg.key] = 0;
  });

  fleetData.forEach(row => {
    const key = getSummaryKey(row["Aircraft Type"]);
    if (key && counts.hasOwnProperty(key)) {
      counts[key] += 1;
    }
  });

  // Construct rows: family, variant, count
  const rows = [];

  summaryConfig.forEach(cfg => {
    if (!cfg || !cfg.key) return;

    const key = cfg.key;
    const count = counts[key];
    if (!count) return;

    const variant = cfg.label;
    const family  = deriveFamilyLabel(variant);

    const pct = total > 0 ? (count / total) * 100 : 0;

    rows.push({
      family,
      variant,
      count,
      pct
    });
  });

  // Sort rows by family then variant
  rows.sort((a, b) => {
    const fam = a.family.localeCompare(b.family);
    if (fam !== 0) return fam;
    return a.variant.localeCompare(b.variant);
  });

  // Update meta header
  meta.textContent = `Total aircraft: ${total} · Variants shown: ${rows.length}`;

  // Render table
  rows.forEach(r => {
    const tr = document.createElement("tr");

    tr.innerHTML = `
      <td>${r.family}</td>
      <td>${r.variant}</td>
      <td class="numeric">${r.count.toLocaleString()}</td>
      <td class="numeric">${formatPct(r.pct)}</td>
    `;

    tbody.appendChild(tr);
  });
}

/* ============================================================================
   HELPERS
============================================================================ */

function formatPct(value) {
  if (value === 0 || isNaN(value)) return "0%";
  return value.toFixed(1) + "%";
}

/**
 * Generate the "family" label from the variant label.
 * This parallels the real-world families:
 * Airbus A319/A320/A321
 * Boeing 737/757/767/777/787
 */
function deriveFamilyLabel(variantLabel) {
  if (!variantLabel) return "Other";

  const v = variantLabel.toUpperCase().trim();

  if (v.startsWith("AIRBUS 319")) return "Airbus A319";
  if (v.startsWith("AIRBUS 320")) return "Airbus A320";
  if (v.startsWith("AIRBUS 321")) return "Airbus A321";

  if (v.includes("737"))       return "Boeing 737";
  if (v.includes("757"))       return "Boeing 757";
  if (v.includes("767"))       return "Boeing 767";
  if (v.includes("777"))       return "Boeing 777";
  if (v.includes("787"))       return "Boeing 787";

  return "Other";
}