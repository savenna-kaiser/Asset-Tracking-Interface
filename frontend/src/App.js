import React, { useEffect, useState } from 'react';
import { Html5QrcodeScanner } from "html5-qrcode";
import { QRCodeSVG } from "qrcode.react";

// ─────────────────────────────────────────────
// Hilfsfunktion: Gerätetyp aus HostTypeID
// ─────────────────────────────────────────────
function getDeviceType(asset) {
  const t = (asset.HostTypeID || '').toLowerCase();
  if (t.includes('notebook') || t.includes('laptop')) return 'Notebook';
  if (t.includes('arbeitsstation') || t.includes('desktop')) return 'Desktop';
  return 'Sonstige';
}

// ─────────────────────────────────────────────
// Hilfsfunktion: Windows-Version aus OS
// ─────────────────────────────────────────────
function getWinVersion(asset) {
  const os = (asset.OS || '').toLowerCase();
  if (os.includes('windows 11')) return 'Windows 11';
  if (os.includes('windows 10')) return 'Windows 10';
  if (os.includes('windows')) return 'Windows (andere)';
  return 'Sonstige';
}

// ─────────────────────────────────────────────
// Kachel-Komponente
// ─────────────────────────────────────────────
function StatCard({ label, value, color, onClick, active }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: active ? color : 'white',
        border: `2px solid ${color}`,
        borderRadius: '10px',
        padding: '16px 20px',
        minWidth: '130px',
        cursor: onClick ? 'pointer' : 'default',
        boxShadow: active ? `0 4px 12px ${color}55` : '0 2px 6px rgba(0,0,0,0.07)',
        transition: 'all 0.15s ease',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '6px'
      }}
    >
      <span style={{ fontSize: '28px', fontWeight: 'bold', color: active ? 'white' : color }}>
        {value}
      </span>
      <span style={{ fontSize: '13px', color: active ? 'white' : '#555', textAlign: 'center' }}>
        {label}
      </span>
    </div>
  );
}

// ─────────────────────────────────────────────
// Übersichtsseite
// ─────────────────────────────────────────────
function OverviewPage({ assets, onFilterAndSwitch }) {
  const total = assets.length;

  // Status
  const statusGroups = [
    { label: 'Neu',          color: '#95a5a6', key: 'status', value: 'Neu' },
    { label: 'Aktiv',        color: '#2ecc71', key: 'status', value: 'Aktiv' },
    { label: 'IT-Büro',      color: '#f39c12', key: 'status', value: 'IT-Büro' },
    { label: 'Keller',       color: '#f39c12', key: 'status', value: 'Keller' },
    { label: 'Unbekannt',    color: '#8e44ad', key: 'status', value: 'Unbekannt' },
    { label: 'Verschrottet', color: '#e74c3c', key: 'status', value: 'Verschrottet' },
  ];

  // Gerätetyp
  const deviceTypes = ['Notebook', 'Desktop', 'Sonstige'].map(type => ({
    label: type,
    color: type === 'Notebook' ? '#2980b9' : type === 'Desktop' ? '#16a085' : '#7f8c8d',
    count: assets.filter(a => getDeviceType(a) === type).length,
    key: 'deviceType',
    value: type
  }));

  // Windows-Version
  const winVersions = ['Windows 10', 'Windows 11', 'Windows (andere)', 'Sonstige'].map(v => ({
    label: v,
    color: v === 'Windows 11' ? '#1abc9c' : v === 'Windows 10' ? '#3498db' : '#95a5a6',
    count: assets.filter(a => getWinVersion(a) === v).length,
    key: 'os',
    value: v
  })).filter(v => v.count > 0);

  // Standort/ONC – Top 10
  const oncMap = {};
  assets.forEach(a => {
    const onc = a.ONC || 'Unbekannt';
    oncMap[onc] = (oncMap[onc] || 0) + 1;
  });
  const oncList = Object.entries(oncMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  const Section = ({ title, children }) => (
    <div style={{ marginBottom: '32px' }}>
      <h3 style={{ margin: '0 0 12px 0', color: '#2c3e50', fontSize: '15px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
        {title}
      </h3>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
        {children}
      </div>
    </div>
  );

  return (
    <div>
      {/* Gesamt */}
      <div style={{ marginBottom: '32px' }}>
        <div style={{
          background: 'linear-gradient(135deg, #2c3e50, #3498db)',
          borderRadius: '12px', padding: '20px 28px',
          display: 'inline-flex', alignItems: 'center', gap: '16px', color: 'white'
        }}>
          <span style={{ fontSize: '42px', fontWeight: 'bold' }}>{total}</span>
          <span style={{ fontSize: '16px', opacity: 0.9 }}>Geräte gesamt</span>
        </div>
      </div>

      {/* Status */}
      <Section title="Status">
        {statusGroups.map(s => {
          const count = assets.filter(a => a.Status === s.value).length;
          return (
            <StatCard
              key={s.label}
              label={s.label}
              value={count}
              color={s.color}
              onClick={() => onFilterAndSwitch('Status', s.value)}
            />
          );
        })}
      </Section>

      {/* Gerätetyp */}
      <Section title="Gerätetyp">
        {deviceTypes.map(d => (
          <StatCard
            key={d.label}
            label={d.label}
            value={d.count}
            color={d.color}
            onClick={() => onFilterAndSwitch('DeviceType', d.value)}
          />
        ))}
      </Section>

      {/* Betriebssystem */}
      <Section title="Betriebssystem">
        {winVersions.map(v => (
          <StatCard
            key={v.label}
            label={v.label}
            value={v.count}
            color={v.color}
            onClick={() => onFilterAndSwitch('OS', v.value)}
          />
        ))}
      </Section>

      {/* Standort/ONC */}
      <Section title="Standort / ONC (Top 10)">
        {oncList.map(([onc, count]) => (
          <StatCard
            key={onc}
            label={onc.length > 20 ? onc.substring(0, 20) + '…' : onc}
            value={count}
            color="#8e44ad"
            onClick={() => onFilterAndSwitch('ONC', onc)}
          />
        ))}
      </Section>
    </div>
  );
}

// ─────────────────────────────────────────────
// Haupt-App
// ─────────────────────────────────────────────
function App() {
  const [assets, setAssets] = useState([]);
  const [search, setSearch] = useState('');
  const [scanningAsset, setScanningAsset] = useState(null);
  const [filters, setFilters] = useState({ Modell: [], OS: [], Status: [], DeviceType: [], ONC: [] });
  const [openFilter, setOpenFilter] = useState(null);
  const [showQrPrint, setShowQrPrint] = useState(false);
  const [page, setPage] = useState('dashboard'); // 'dashboard' | 'overview'

  const STATUS_OPTIONS = [
    { label: 'Neu',          color: '#95a5a6' },
    { label: 'Aktiv',        color: '#2ecc71' },
    { label: 'IT-Büro',      color: '#f39c12' },
    { label: 'Keller',       color: '#f39c12' },
    { label: 'Unbekannt',    color: '#8e44ad' },
    { label: 'Verschrottet', color: '#e74c3c' },
  ];

  useEffect(() => {
    fetch('http://localhost:5000/api/clients')
      .then(res => res.json())
      .then(data => setAssets(data))
      .catch(err => console.error(err));
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest('.filter-dropdown')) setOpenFilter(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!scanningAsset) return;
    const scanner = new Html5QrcodeScanner("qr-reader", { fps: 10, qrbox: 250 }, false);
    scanner.render(
      (decodedText) => {
        fetch('http://localhost:5000/api/update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ HostName: scanningAsset.HostName, BiosSerial: scanningAsset.BiosSerial, status: decodedText })
        }).then(() => {
          setAssets(prev => prev.map(a =>
            a.HostName === scanningAsset.HostName && a.BiosSerial === scanningAsset.BiosSerial
              ? { ...a, Status: decodedText, isNew: false } : a
          ));
        });
        scanner.clear();
        setScanningAsset(null);
      },
      () => {}
    );
    return () => { scanner.clear().catch(() => {}); };
  }, [scanningAsset]);

  useEffect(() => {
    document.body.style.overflow = scanningAsset ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [scanningAsset]);

  // Klick auf Kachel → Filter setzen + zur Tabelle wechseln
  const handleFilterAndSwitch = (filterKey, value) => {
    setFilters({ Modell: [], OS: [], Status: [], DeviceType: [], ONC: [] });
    setFilters(f => ({ ...f, [filterKey]: [value] }));
    setPage('dashboard');
  };

  const uniqueValues = (key) =>
    [...new Set(assets.map(a => a[key]).filter(Boolean))].sort();

  const toggleFilter = (filterKey, value) => {
    setFilters(f => {
      const current = f[filterKey];
      return { ...f, [filterKey]: current.includes(value) ? current.filter(v => v !== value) : [...current, value] };
    });
  };

  const filteredAssets = assets.filter(a => {
    const matchSearch =
      a.HostName?.toLowerCase().includes(search.toLowerCase()) ||
      a.Modell?.toLowerCase().includes(search.toLowerCase()) ||
      a.BiosSerial?.toLowerCase().includes(search.toLowerCase()) ||
      a.ActiveUser?.toLowerCase().includes(search.toLowerCase());
    const matchModell     = filters.Modell.length     ? filters.Modell.includes(a.Modell)         : true;
    const matchOS         = filters.OS.length         ? filters.OS.includes(getWinVersion(a))      : true;
    const matchStatus     = filters.Status.length     ? filters.Status.includes(a.Status)          : true;
    const matchDeviceType = filters.DeviceType.length ? filters.DeviceType.includes(getDeviceType(a)) : true;
    const matchONC        = filters.ONC.length        ? filters.ONC.includes(a.ONC)                : true;
    return matchSearch && matchModell && matchOS && matchStatus && matchDeviceType && matchONC;
  });

  const handleStatusChange = (asset, newStatus) => {
    fetch('http://localhost:5000/api/update', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ HostName: asset.HostName, BiosSerial: asset.BiosSerial, status: newStatus })
    }).then(() => {
      setAssets(prev => prev.map(a =>
        a.HostName === asset.HostName && a.BiosSerial === asset.BiosSerial
          ? { ...a, Status: newStatus, isNew: false } : a
      ));
    });
  };

  const getStatusColor = (status) =>
    STATUS_OPTIONS.find(o => o.label === status)?.color || '#95a5a6';

  const hasActiveFilters = Object.values(filters).some(v => v.length > 0);

  const FilterHeader = ({ label, filterKey, options }) => {
    const active = filters[filterKey] || [];
    const isOpen = openFilter === filterKey;
    return (
      <th style={{ padding: '10px', textAlign: 'left', verticalAlign: 'top', position: 'relative' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <span style={{ fontWeight: 'bold' }}>{label}</span>
          <div className="filter-dropdown" style={{ position: 'relative' }}>
            <button
              onClick={() => setOpenFilter(isOpen ? null : filterKey)}
              style={{ fontSize: '12px', padding: '2px 8px', borderRadius: '4px', border: '1px solid #bbb', background: active.length > 0 ? '#d6eaf8' : 'white', cursor: 'pointer', whiteSpace: 'nowrap' }}
            >
              {active.length > 0 ? `${label} (${active.length})` : 'Alle ▾'}
            </button>
            {isOpen && (
              <div style={{ position: 'absolute', top: '100%', left: 0, zIndex: 100, background: 'white', border: '1px solid #ccc', borderRadius: '6px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)', minWidth: '180px', maxHeight: '260px', overflowY: 'auto', padding: '6px 0' }}>
                <div onClick={() => setFilters(f => ({ ...f, [filterKey]: [] }))} style={{ padding: '5px 12px', cursor: 'pointer', fontSize: '12px', color: '#e74c3c', borderBottom: '1px solid #eee', marginBottom: '4px' }}>
                  ✕ Auswahl aufheben
                </div>
                {options.map(opt => (
                  <label key={opt} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '5px 12px', cursor: 'pointer', fontSize: '13px', background: active.includes(opt) ? '#eaf4fb' : 'transparent' }}>
                    <input type="checkbox" checked={active.includes(opt)} onChange={() => toggleFilter(filterKey, opt)} style={{ cursor: 'pointer' }} />
                    {opt}
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>
      </th>
    );
  };

  const PlainHeader = ({ label }) => (
    <th style={{ padding: '10px', textAlign: 'left', verticalAlign: 'top' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <span style={{ fontWeight: 'bold' }}>{label}</span>
        <div style={{ height: '24px' }} />
      </div>
    </th>
  );

  // QR-Druck-Ansicht
  if (showQrPrint) {
    return (
      <div style={{ padding: '30px', fontFamily: 'Arial', background: 'white', minHeight: '100vh' }}>
        <div className="no-print" style={{ display: 'flex', gap: '12px', marginBottom: '30px', alignItems: 'center' }}>
          <h2 style={{ margin: 0 }}>QR-Codes drucken</h2>
          <button onClick={() => window.print()} style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#2ecc71', color: 'white', cursor: 'pointer', fontSize: '14px' }}>🖨️ Drucken</button>
          <button onClick={() => setShowQrPrint(false)} style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#95a5a6', color: 'white', cursor: 'pointer', fontSize: '14px' }}>← Zurück</button>
        </div>
        <style>{`@media print { .no-print { display: none !important; } body { margin: 0; } }`}</style>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '30px' }}>
          {STATUS_OPTIONS.map(opt => (
            <div key={opt.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', padding: '24px 30px', border: `3px solid ${opt.color}`, borderRadius: '12px', width: '180px', pageBreakInside: 'avoid' }}>
              <QRCodeSVG value={opt.label} size={140} />
              <span style={{ fontSize: '18px', fontWeight: 'bold', color: opt.color, textAlign: 'center' }}>{opt.label}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial', background: '#f5f6fa', minHeight: '100vh' }}>

      {/* QR-Scanner Modal */}
      {scanningAsset && (
        <div onClick={(e) => { if (e.target === e.currentTarget) setScanningAsset(null); }}
          style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: 'white', borderRadius: '12px', padding: '24px', width: '360px', maxWidth: '90vw', boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <div style={{ fontWeight: 'bold', fontSize: '16px' }}>QR-Code scannen</div>
                <div style={{ fontSize: '13px', color: '#888', marginTop: '2px' }}>{scanningAsset.HostName} · {scanningAsset.Modell}</div>
              </div>
              <button onClick={() => setScanningAsset(null)} style={{ width: '30px', height: '30px', borderRadius: '50%', border: 'none', background: '#ecf0f1', cursor: 'pointer', fontSize: '16px' }}>✕</button>
            </div>
            <div id="qr-reader" style={{ borderRadius: '8px', overflow: 'hidden' }} />
          </div>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <h1 style={{ margin: 0 }}>Asset Dashboard</h1>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setShowQrPrint(true)}
            style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#3498db', color: 'white', cursor: 'pointer', fontSize: '14px' }}
          >
            🖨️ QR-Codes drucken
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', borderBottom: '2px solid #dcdde1' }}>
        {[{ key: 'overview', label: '📊 Übersicht' }, { key: 'dashboard', label: '📋 Geräteliste' }].map(tab => (
          <button
            key={tab.key}
            onClick={() => setPage(tab.key)}
            style={{
              padding: '8px 20px', border: 'none', cursor: 'pointer', fontSize: '14px',
              background: page === tab.key ? 'white' : 'transparent',
              color: page === tab.key ? '#2c3e50' : '#888',
              fontWeight: page === tab.key ? 'bold' : 'normal',
              borderRadius: '8px 8px 0 0',
              borderBottom: page === tab.key ? '2px solid #3498db' : '2px solid transparent',
              marginBottom: '-2px'
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Übersichtsseite */}
      {page === 'overview' && (
        <OverviewPage assets={assets} onFilterAndSwitch={handleFilterAndSwitch} />
      )}

      {/* Geräteliste */}
      {page === 'dashboard' && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
            <input
              type="text"
              placeholder="Suche nach HostName, Modell, ServiceTag oder User..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ padding: '10px', width: '400px', borderRadius: '8px', border: '1px solid #ccc' }}
            />
            {hasActiveFilters && (
              <button
                onClick={() => setFilters({ Modell: [], OS: [], Status: [], DeviceType: [], ONC: [] })}
                style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: '#e74c3c', color: 'white', cursor: 'pointer', fontSize: '13px' }}
              >
                Filter zurücksetzen
              </button>
            )}
            <span style={{ fontSize: '13px', color: '#888' }}>
              {filteredAssets.length} von {assets.length} Geräten
            </span>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', background: 'white', borderRadius: '10px', overflow: 'hidden' }}>
            <thead style={{ background: '#dcdde1' }}>
              <tr>
                <PlainHeader label="HostName" />
                <FilterHeader label="Modell"     filterKey="Modell"     options={uniqueValues('Modell')} />
                <PlainHeader label="Service Tag" />
                <FilterHeader label="OS"         filterKey="OS"         options={['Windows 10', 'Windows 11', 'Windows (andere)', 'Sonstige']} />
                <PlainHeader label="Letzter Boot" />
                <PlainHeader label="User" />
                <FilterHeader label="Status"     filterKey="Status"     options={STATUS_OPTIONS.map(o => o.label)} />
                <PlainHeader label="Aktionen" />
              </tr>
            </thead>
            <tbody>
              {filteredAssets.map((asset, index) => {
                const bootDate = asset.LastBootUpTime ? new Date(asset.LastBootUpTime) : null;
                const rowKey = `${asset.HostName || 'unknown'}-${asset.BiosSerial || 'no-bios'}-${index}`;
                return (
                  <tr key={rowKey} style={{ background: asset.isNew ? '#d6eaf8' : 'transparent', borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '6px' }}>{asset.HostName}</td>
                    <td style={{ padding: '6px' }}>{asset.Modell}</td>
                    <td style={{ padding: '6px' }} title={asset.BiosSerial}>
                      {asset.BiosSerial?.substring(0, 10)}{asset.BiosSerial?.length > 10 ? '…' : ''}
                    </td>
                    <td style={{ padding: '6px' }}>{asset.OS} ({asset.OSArchitecture})</td>
                    <td style={{ padding: '6px' }}>{bootDate && !isNaN(bootDate) ? bootDate.toLocaleString() : ''}</td>
                    <td style={{ padding: '6px' }}>{asset.ActiveUser}</td>
                    <td style={{ padding: '6px' }}>
                      <select
                        value={asset.Status}
                        onChange={(e) => handleStatusChange(asset, e.target.value)}
                        style={{ background: getStatusColor(asset.Status), color: 'white', padding: '4px 8px', borderRadius: '6px', border: 'none', cursor: 'pointer' }}
                      >
                        {STATUS_OPTIONS.map(opt => (
                          <option key={opt.label} value={opt.label} style={{ background: opt.color, color: 'white' }}>{opt.label}</option>
                        ))}
                      </select>
                    </td>
                    <td style={{ padding: '6px' }}>
                      <button
                        onClick={() => setScanningAsset(asset)}
                        style={{ padding: '4px 8px', borderRadius: '6px', border: 'none', background: '#3498db', color: 'white', cursor: 'pointer' }}
                      >
                        QR-Code
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

export default App;