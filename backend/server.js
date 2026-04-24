const express = require('express');
const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 5000;

// Path to the external inventory export (e.g. from Docusnap or similar ITSM tool)
// Adjust this path to match your environment
const INVENTORY_SOURCE_FILE = path.join(
  'C:\\inventory-export',
  'Inventory2Dashboard.csv'
);

const DASHBOARD_FILE = path.join(__dirname, 'data', 'assets.csv');

const DASHBOARD_SEPARATOR = ';';

// Columns of assets.csv – the leading data source
const COLUMNS = [
  'Key', 'HostName', 'HostTypeID', 'ActiveUser', 'OS', 'OSArchitecture',
  'BiosSerial', 'SystemManufacturer', 'LastBootUpTime', 'SystemProductName',
  'BuildNumber', 'ONC', 'Status', 'Kommentar', 'LetzteAenderung', 'isNew'
];

// ------------------------
// Load CSV
// ------------------------
function loadCSV(filePath) {
  return new Promise((resolve) => {
    if (!fs.existsSync(filePath)) return resolve([]);

    const firstLine = fs.readFileSync(filePath, 'utf8').split(/\r?\n/)[0];
    const separator = firstLine.includes(';') ? ';' : '\t';

    const results = [];
    fs.createReadStream(filePath)
      .pipe(csv({
        separator,
        quote: '"',
        mapHeaders: ({ header }) => header.replace(/^\uFEFF/, '').replace(/"/g, '').trim()
      }))
      .on('data', (data) => results.push(data))
      .on('end', () => resolve(results));
  });
}

// ------------------------
// Generate unique key per asset
// ------------------------
function createKey(entry) {
  return `${entry.HostName}__${entry.BiosSerial || entry.ServiceTag || ''}`;
}

// ------------------------
// Map inventory entry to asset object
// ------------------------
function inventoryToAsset(d, status = 'Neu') {
  return {
    Key:                createKey(d),
    HostName:           d.HostName            || '',
    HostTypeID:         d.HostTypeID          || '',
    ActiveUser:         d.ActiveUser          || '',
    OS:                 d.OS                  || '',
    OSArchitecture:     d.OSArchitecture      || '',
    BiosSerial:         d.BiosSerial          || '',
    SystemManufacturer: d.SystemManufacturer  || '',
    LastBootUpTime:     d.LastBootUpTime       || '',
    SystemProductName:  d.SystemProductName   || '',
    BuildNumber:        d.BuildNumber         || '',
    ONC:                d.ONC                 || '',
    Status:             status,
    Kommentar:          '',
    LetzteAenderung:    new Date().toISOString(),
    isNew:              true
  };
}

// ------------------------
// Save dashboard CSV
// ------------------------
function saveDashboardData(data) {
  const header = COLUMNS.join(DASHBOARD_SEPARATOR) + '\n';

  const rows = data.map(d =>
    COLUMNS.map(col => {
      const val = d[col] ?? '';
      return String(val).replace(/;/g, ',');
    }).join(DASHBOARD_SEPARATOR)
  ).join('\n');

  const dir = path.dirname(DASHBOARD_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  fs.writeFileSync(DASHBOARD_FILE, header + rows, 'utf8');
}

// ------------------------
// API: GET /api/clients
// Reads assets.csv – no live inventory dependency
// ------------------------
app.get('/api/clients', async (req, res) => {
  try {
    const data = await loadCSV(DASHBOARD_FILE);

    const result = data.map(d => ({
      ...d,
      Modell: d.SystemProductName || '',
      isNew:  d.isNew === 'true' || d.isNew === true
    }));

    // New entries first
    result.sort((a, b) => (b.isNew === true) - (a.isNew === true));

    res.json(result);
  } catch (err) {
    console.error('Error in /api/clients:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ------------------------
// API: POST /api/update
// Updates status/comment of an existing asset
// ------------------------
app.post('/api/update', async (req, res) => {
  const { HostName, BiosSerial, status, kommentar } = req.body;

  if (!HostName || !BiosSerial) {
    return res.status(400).json({ error: 'HostName or BiosSerial missing' });
  }

  try {
    const existing = await loadCSV(DASHBOARD_FILE);
    const key = `${HostName}__${BiosSerial}`;
    const index = existing.findIndex(e => e.Key === key);

    if (index >= 0) {
      existing[index].Status          = status    ?? existing[index].Status;
      existing[index].Kommentar       = kommentar ?? existing[index].Kommentar;
      existing[index].LetzteAenderung = new Date().toISOString();
      existing[index].isNew           = false;
    } else {
      return res.status(404).json({ error: 'Asset not found' });
    }

    saveDashboardData(existing);
    res.json({ success: true });
  } catch (err) {
    console.error('Error in /api/update:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ------------------------
// API: POST /api/import
// Imports new/changed entries from the inventory export CSV
// - New devices are added (Status: Neu)
// - Existing devices: only technical fields are updated
//   (Status, Kommentar, LetzteAenderung are preserved)
// ------------------------
app.post('/api/import', async (req, res) => {
  try {
    const inventory = await loadCSV(INVENTORY_SOURCE_FILE);
    const existing  = await loadCSV(DASHBOARD_FILE);

    const existingMap = {};
    existing.forEach(d => {
      if (d.Key) existingMap[d.Key] = d;
    });

    let added   = 0;
    let updated = 0;

    inventory.forEach(d => {
      const key = createKey(d);

      if (existingMap[key]) {
        // Existing device: update only technical fields
        const e = existingMap[key];
        e.HostTypeID         = d.HostTypeID          || e.HostTypeID;
        e.ActiveUser         = d.ActiveUser          || e.ActiveUser;
        e.OS                 = d.OS                  || e.OS;
        e.OSArchitecture     = d.OSArchitecture      || e.OSArchitecture;
        e.SystemManufacturer = d.SystemManufacturer  || e.SystemManufacturer;
        e.LastBootUpTime     = d.LastBootUpTime       || e.LastBootUpTime;
        e.SystemProductName  = d.SystemProductName   || e.SystemProductName;
        e.BuildNumber        = d.BuildNumber         || e.BuildNumber;
        e.ONC                = d.ONC                 || e.ONC;
        // Status, Kommentar, LetzteAenderung, isNew remain unchanged
        updated++;
      } else {
        // New device
        existingMap[key] = inventoryToAsset(d);
        added++;
      }
    });

    saveDashboardData(Object.values(existingMap));
    res.json({ success: true, added, updated });
  } catch (err) {
    console.error('Error in /api/import:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ------------------------
// API: GET /api/stats
// ------------------------
app.get('/api/stats', async (req, res) => {
  try {
    const data = await loadCSV(DASHBOARD_FILE);
    const stats = {
      total:        data.length,
      neu:          data.filter(d => d.isNew === 'true' || d.isNew === true).length,
      aktiv:        data.filter(d => d.Status === 'Aktiv').length,
      verschrottet: data.filter(d => d.Status === 'Verschrottet').length,
    };
    res.json(stats);
  } catch (err) {
    console.error('Error in /api/stats:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ------------------------
// One-time import on startup if assets.csv does not exist
// ------------------------
(async () => {
  if (!fs.existsSync(DASHBOARD_FILE)) {
    console.log('assets.csv not found – running initial import from inventory source...');
    const inventory = await loadCSV(INVENTORY_SOURCE_FILE);
    const assets = inventory.map(d => inventoryToAsset(d));
    saveDashboardData(assets);
    console.log(`assets.csv created with ${assets.length} entries.`);
  } else {
    console.log('assets.csv found – skipping initial import.');
  }
})();

// ------------------------
// Start server
// ------------------------
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
