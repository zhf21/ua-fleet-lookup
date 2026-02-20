<?php
// /public_html/tools/update-changelog.php
// Auto-updates fleet-changes.json when fleet.json changes.
// Designed for shared hosting + cron.

date_default_timezone_set('UTC');

$fleetPath   = __DIR__ . '/../fleet.json';
$prevPath    = __DIR__ . '/../_fleet_prev.json';
$changesPath = __DIR__ . '/../fleet-changes.json';
$hashPath    = __DIR__ . '/../_fleet_hash.txt';

// ---- Config: which fields should generate change entries?
$TRACK_FIELDS = [
  'Aircraft Type',
  'Configuration',
  'NEXT Cabin',
  'Starlink',
  'Livery',
  'Delivery Date',
  'First Flight'
];

// ---- Helpers
function readJson($path) {
  if (!file_exists($path)) return null;
  $raw = file_get_contents($path);
  if ($raw === false) return null;
  $data = json_decode($raw, true);
  return is_array($data) ? $data : null;
}

function writeJsonPretty($path, $data) {
  $json = json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);
  return file_put_contents($path, $json . "\n", LOCK_EX) !== false;
}

function norm($v) {
  if ($v === null) return '';
  if (is_bool($v)) return $v ? 'true' : 'false';
  return trim((string)$v);
}

function nowIso() {
  return gmdate('c'); // ISO8601 in UTC
}

// ---- 0) Fleet must exist
if (!file_exists($fleetPath)) {
  // Nothing to do
  exit(0);
}

// ---- 1) Change detection: hash fleet.json so we only diff when it actually changes
$currHash = hash_file('sha256', $fleetPath);
$lastHash = file_exists($hashPath) ? trim((string)file_get_contents($hashPath)) : '';

if ($currHash && $currHash === $lastHash) {
  // No changes since last run
  exit(0);
}

// ---- 2) Load current + previous
$current = readJson($fleetPath);
if (!$current) exit(0);

$previous = readJson($prevPath);
if (!$previous) {
  // First run: initialize snapshot + empty changes file if needed
  if (!file_exists($changesPath)) writeJsonPretty($changesPath, []);
  writeJsonPretty($prevPath, $current);
  file_put_contents($hashPath, $currHash . "\n", LOCK_EX);
  exit(0);
}

// ---- 3) Index rows by Registration (primary), fallback Fleet Number
function indexFleet($rows) {
  $idx = [];
  foreach ($rows as $r) {
    if (!is_array($r)) continue;
    $reg = norm($r['Registration'] ?? '');
    $fn  = norm($r['Fleet Number'] ?? '');

    $key = $reg !== '' ? ('REG:' . strtoupper($reg)) : ($fn !== '' ? ('FN:' . $fn) : null);
    if (!$key) continue;

    $idx[$key] = $r;
  }
  return $idx;
}

$currIdx = indexFleet($current);
$prevIdx = indexFleet($previous);

// ---- 4) Load existing change log
$changes = readJson($changesPath);
if (!is_array($changes)) $changes = [];

$newEvents = [];
$ts = nowIso();

// ---- 5) Detect ADD / REMOVE
foreach ($currIdx as $key => $row) {
  if (!isset($prevIdx[$key])) {
    $newEvents[] = [
      'timestamp'  => $ts,
      'type'       => 'ADD',
      'aircraft'   => norm($row['Registration'] ?? ''),
      'fleetNumber'=> norm($row['Fleet Number'] ?? ''),
      'field'      => 'Aircraft',
      'oldValue'   => null,
      'newValue'   => 'Added to fleet.json',
      'source'     => 'fleet.json update',
      'confidence' => 'High'
    ];
  }
}

foreach ($prevIdx as $key => $row) {
  if (!isset($currIdx[$key])) {
    $newEvents[] = [
      'timestamp'  => $ts,
      'type'       => 'REMOVE',
      'aircraft'   => norm($row['Registration'] ?? ''),
      'fleetNumber'=> norm($row['Fleet Number'] ?? ''),
      'field'      => 'Aircraft',
      'oldValue'   => 'Present in previous fleet.json',
      'newValue'   => null,
      'source'     => 'fleet.json update',
      'confidence' => 'Medium'
    ];
  }
}

// ---- 6) Detect field updates
foreach ($currIdx as $key => $currRow) {
  if (!isset($prevIdx[$key])) continue;

  $prevRow = $prevIdx[$key];

  foreach ($TRACK_FIELDS as $field) {
    $old = norm($prevRow[$field] ?? '');
    $new = norm($currRow[$field] ?? '');

    if ($old === $new) continue;

    $newEvents[] = [
      'timestamp'  => $ts,
      'type'       => 'UPDATE',
      'aircraft'   => norm($currRow['Registration'] ?? ''),
      'fleetNumber'=> norm($currRow['Fleet Number'] ?? ''),
      'field'      => $field,
      'oldValue'   => $old === '' ? null : $old,
      'newValue'   => $new === '' ? null : $new,
      'source'     => 'fleet.json update',
      'confidence' => 'High'
    ];
  }
}

// ---- 7) Append + cap log length (optional but recommended)
if (count($newEvents) > 0) {
  // Put newest first for convenience (UI can still sort)
  $changes = array_merge($newEvents, $changes);

  // Cap to last 1000 events to keep file small (adjust as desired)
  if (count($changes) > 1000) {
    $changes = array_slice($changes, 0, 1000);
  }

  writeJsonPretty($changesPath, $changes);
}

// ---- 8) Update snapshot + hash so next run compares correctly
writeJsonPretty($prevPath, $current);
file_put_contents($hashPath, $currHash . "\n", LOCK_EX);

exit(0);