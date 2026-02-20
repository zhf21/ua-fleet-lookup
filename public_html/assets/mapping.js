// mapping.js

/**
 * Map a full "Aircraft Type" string to one of our summary keys.
 */
export function getSummaryKey(aircraftType) {
  const full = (aircraftType || '').trim();
  if (!full) return null;
  const upper = full.toUpperCase();

  // Airbus
  if (upper.startsWith('A319')) return 'a319-100';
  if (upper.startsWith('A320')) return 'a320-200';
  if (upper.startsWith('A321') && (/NEO/i.test(full) || /NX/i.test(full))) {
    return 'a321neo';
  }

  // 737 family
  if (upper.startsWith('737')) {
    if (/MAX\s*8/i.test(upper)) return '737-max-8';
    if (/MAX\s*9/i.test(upper)) return '737-max-9';

    const m = upper.match(/^737-([0-9A-Z]+)/);
    if (m) {
      const first = m[1][0];
      if (first === '7') return '737-700';
      if (first === '8') return '737-800';
      if (first === '9') {
        if (/ER/.test(upper)) return '737-900er';
        return '737-900';
      }
    }
  }

  // 757
  if (upper.startsWith('757')) {
    const m = upper.match(/^757-([0-9A-Z]+)/);
    if (m) {
      const d = m[1][0];
      if (d === '2') return '757-200';
      if (d === '3') return '757-300';
    }
  }

  // 767
  if (upper.startsWith('767')) {
    const m = upper.match(/^767-([0-9A-Z]+)/);
    if (m) {
      const d = m[1][0];
      if (d === '3' && /ER/.test(upper)) return '767-300er';
      if (d === '4' && /ER/.test(upper)) return '767-400er';
    }
  }

  // 777
  if (upper.startsWith('777')) {
    const m = upper.match(/^777-([0-9A-Z]+)/);
    if (m) {
      const d = m[1][0];
      if (d === '2') {
        if (/ER/.test(upper)) return '777-200er';
        return '777-200';
      }
      if (d === '3' && /ER/.test(upper)) return '777-300er';
    }
  }

  // 787
  if (upper.startsWith('787')) {
    const m = upper.match(/787-(\d+)/);
    if (m) {
      const digits = m[1];
      if (digits.startsWith('8')) return '787-8';
      if (digits.startsWith('9')) return '787-9';
      if (digits.startsWith('10')) return '787-10';
    }
  }

  return null;
}

export const summaryConfig = [
  { key: 'a319-100',    label: 'Airbus 319-100' },
  { key: 'a320-200',    label: 'Airbus 320-200' },
  { key: 'a321neo',     label: 'Airbus 321neo' },
  { key: '737-700',     label: 'Boeing 737-700' },
  { key: '737-800',     label: 'Boeing 737-800' },
  { key: '737-900',     label: 'Boeing 737-900' },
  { key: '737-900er',   label: 'Boeing 737-900ER' },
  { key: '737-max-8',   label: 'Boeing 737 MAX 8' },
  { key: '737-max-9',   label: 'Boeing 737 MAX 9' },
  { key: '757-200',     label: 'Boeing 757-200' },
  { key: '757-300',     label: 'Boeing 757-300' },
  { key: '767-300er',   label: 'Boeing 767-300ER' },
  { key: '767-400er',   label: 'Boeing 767-400ER' },
  { key: '777-200',     label: 'Boeing 777-200' },
  { key: '777-200er',   label: 'Boeing 777-200ER' },
  { key: '777-300er',   label: 'Boeing 777-300ER' },
  { key: '787-8',       label: 'Boeing 787-8' },
  { key: '787-9',       label: 'Boeing 787-9' },
  { key: '787-10',      label: 'Boeing 787-10' }
];

export const nextEligibleKeys = new Set([
  'a319-100',
  'a320-200',
  'a321neo',
  '737-800',
  '737-900er',
  '737-max-8',
  '737-max-9'
]);