# IT Asset Tracking Dashboard

Ein schlankes, selbst gehostetes Web-Tool zur Verwaltung und Statusverfolgung von IT-Geräten (PCs, Notebooks, Workstations) im Unternehmensumfeld.

Das Tool entstand aus einem konkreten Praxisproblem: Inventarisierungstools wie Docusnap liefern detaillierte Hardwaredaten, bieten aber keine einfache Möglichkeit, den Lebenszyklus einzelner Geräte zu verfolgen oder operative Kommentare zu hinterlegen. Dieses Dashboard ergänzt genau diese Lücke.

> **Hinweis:** Dieses Projekt wurde mit KI-Unterstützung (GitHub Copilot / Claude) für Code-Generierung und Debugging entwickelt. Die Anwendung selbst enthält keine KI-Komponenten.

---

## Was es kann

- **Geräteimport** aus einem Docusnap-CSV-Export (oder kompatiblem Inventartool)
- **Statusverwaltung** pro Gerät: Neu · Aktiv · IT-Büro · Keller · Unbekannt · Verschrottet
- **Statusupdate per QR-Code** – QR-Labels ausdrucken, mit dem Smartphone scannen und Gerätestatus direkt vor Ort aktualisieren
- **Übersichts-Dashboard** mit Aufschlüsselung nach Status, Gerätetyp, Betriebssystem und Standort
- **Filter & Suche** über Hostname, Modell, Seriennummer und Benutzer
- **Persistenter Zustand** – Status, Kommentare und Zeitstempel werden in einer lokalen CSV gespeichert; Reimport aus dem Inventartool überschreibt keine operativen Daten

---

## Architektur

```
asset-tracking-dashboard/
├── backend/
│   ├── server.js              # Express REST API
│   ├── package.json
│   └── data/
│       ├── assets.csv         # Lokaler Zustand (im Produktivbetrieb git-ignoriert)
│       └── assets_sample.json # Beispieldaten für die Entwicklung
└── frontend/
    ├── src/
    │   └── App.js             # React SPA (eine Datei, kein Framework-Overhead)
    └── package.json
```

Das Backend liest und schreibt eine lokale `assets.csv` als Datenbank. Das ist bewusst so – das Tool ist für einen einzelnen Intranet-Standort konzipiert, wo eine vollwertige Datenbank unverhältnismäßig wäre.

### API-Endpunkte

| Methode | Pfad           | Beschreibung                                               |
|---------|----------------|-------------------------------------------------------------|
| GET     | /api/clients   | Gibt alle Assets zurück (neue Einträge zuerst)             |
| POST    | /api/update    | Aktualisiert Status/Kommentar eines einzelnen Assets       |
| POST    | /api/import    | Importiert/merged Daten aus der Inventarquelle             |
| GET     | /api/stats     | Gibt aggregierte Zählungen nach Status zurück              |

---

## Technologien

| Technologie       | Verwendung                                      |
|-------------------|-------------------------------------------------|
| React 18          | Frontend SPA                                    |
| html5-qrcode      | QR-Code-Scanner im Browser                      |
| qrcode.react      | QR-Code-Generierung für den Druckbereich        |
| Node.js / Express | REST API Backend                                |
| csv-parser        | CSV-Verarbeitung                                |
| Flat-file CSV     | Datenspeicherung (keine Datenbank erforderlich) |

---

## Voraussetzungen

- Node.js 18+
- Netzwerkzugang zur Inventarquelle (z. B. Docusnap-Exportverzeichnis)

---

## Installation & Start

```bash
# Repository klonen
git clone https://github.com/savenna-kaiser/IT-Asset-Tracking-Dashboard.git
cd IT-Asset-Tracking-Dashboard

# Backend starten
cd backend
npm install
node server.js        # Läuft auf http://localhost:5000

# Frontend starten (separates Terminal)
cd frontend
npm install
npm start             # Läuft auf http://localhost:3000
```

### Erster Start

Beim Start prüft das Backend, ob bereits eine `assets.csv` existiert. Falls nicht, wird automatisch ein initialer Import aus `INVENTORY_SOURCE_FILE` gestartet. Diesen Pfad in `backend/server.js` auf den eigenen Docusnap-Export anpassen:

```js
const INVENTORY_SOURCE_FILE = path.join(
  'C:\\inventory-export',
  'Inventory2Dashboard.csv'
);
```

Für die lokale Entwicklung können die Beispieldaten aus `backend/data/assets_sample.json` genutzt werden.

---

## Importlogik

Der `/api/import`-Endpunkt merged neue Inventardaten, ohne operative Felder zu überschreiben:

- **Neue Geräte** (noch nicht in `assets.csv`) werden mit Status `Neu` hinzugefügt
- **Bekannte Geräte** erhalten aktualisierte technische Felder (OS, Modell, letzter Bootvorgang etc.)
- **Operative Felder** – Status, Kommentar, LetzteAenderung – werden durch einen Import nie überschrieben

Das macht einen regelmäßigen, automatisierten Reimport sicher und praktikabel.

---

## QR-Code-Workflow

Die App enthält eine Druckseite (*QR-Codes drucken*), die für jeden Statuswert ein QR-Label generiert. Diese Labels werden ausgedruckt und an physischen Orten platziert (Lagerregal, Entsorgungsbox, IT-Büro etc.). In der Geräteliste lässt sich per Klick auf „QR-Code" die Kamera öffnen und durch Scannen eines Labels der Status eines Geräts sofort aktualisieren – ohne manuelle Eingabe.

---

## Bekannte Einschränkungen & mögliche Erweiterungen

- Kein Mehrbenutzer-Betrieb: keine Authentifizierung, kein Schreibschutz bei gleichzeitigem Zugriff
- Nicht für sehr große Flotten geeignet (ab ca. 500+ Geräten spürbar langsamer)
- Mögliche Erweiterungen: MSSQL-Backend (Abhängigkeiten bereits im Projekt vorhanden), Benutzerauthentifizierung, Excel-Export, E-Mail-Benachrichtigung bei neu entdeckten Geräten

---

## Sprachversionen

- 🇬🇧 [English version (README.md)](README.md)
