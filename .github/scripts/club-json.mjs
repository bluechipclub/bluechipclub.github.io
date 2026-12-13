// Erzeugt daten/club.json aus den Liga-Daten der Startseite (eine Quelle der Wahrheit).
// Liest: index.html (liga-data), spieler/index.html (Spielerkarten), tafel/index.html (Blind-Struktur).
// Aufruf: node .github/scripts/club-json.mjs  (läuft auch automatisch per GitHub Action)
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

const BASIS = 'https://bluechipclub.de/';
const lies = (p) => readFileSync(p, 'utf8');

const index = lies('index.html');
const m = index.match(/<script type="application\/json" id="liga-data">([\s\S]*?)<\/script>/);
if (!m) throw new Error('liga-data nicht gefunden');
const DATA = JSON.parse(m[1]);
const S = DATA.settings || {};
const P = S.points || {};

// gleiche Regeln wie canon()/standings() in index.html
const aliases = S.aliases || {};
const canon = (n) => {
  n = String(n || '').trim();
  if (!n) return '';
  const low = n.toLowerCase();
  for (const [a, b] of Object.entries(aliases)) if (a.toLowerCase() === low) return b;
  const hit = (DATA.players || []).find((x) => x.toLowerCase() === low);
  return hit || n;
};
const finishers = (t) => [...(t.results || []), ...(t.places || [])];

const stats = new Map();
const get = (n) => {
  if (!stats.has(n)) stats.set(n, { punkte: 0, turniere: 0, p1: 0, p2: 0, p3: 0, p4: 0, p5: 0, p6: 0 });
  return stats.get(n);
};
const turniere = [];
for (const t of DATA.tournaments || []) {
  if (t.online) continue;
  const plaetze = [];
  const podium = new Set();
  for (const r of finishers(t)) {
    if (!r || !r.name || !r.name.trim()) continue;
    const name = r.name.trim();
    const s = get(name);
    s.punkte += Number(P['p' + r.place]) || 0;
    if (r.place <= 6) s['p' + r.place]++;
    podium.add(name);
    plaetze.push({ platz: r.place, name });
  }
  const teilnehmer = [...new Set([...(t.participants || []), ...podium])];
  for (const n of teilnehmer) { const s = get(n); s.turniere++; s.punkte += Number(P.teil) || 0; }
  plaetze.sort((a, b) => a.platz - b.platz);
  turniere.push({ id: t.id, datum: t.date, titel: t.title, teilnehmer, plaetze });
}

// Spielerkarten aus der Spieler-Seite (gleiche Liste wie bluechipclub.de/spieler/)
const sp = lies('spieler/index.html');
const karten = new Map();
for (const k of sp.matchAll(/\{n:"([^"]+)",img:"([^"]+)"/g)) karten.set(k[1], k[2]);

const slug = (n) => n.toLowerCase().replace(/ö/g, 'oe').replace(/ä/g, 'ae').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const aliasKeys = new Set(Object.keys(aliases).map((a) => a.toLowerCase()));
// nur Vornamen: Alias mit zweitem Wort länger als ein Kürzel (z. B. Nachname) wird nicht veröffentlicht
const oeffentlich = (a) => { const w = a.trim().split(/\s+/); return w.length === 1 || w.slice(1).every((x) => x.replace('.', '').length <= 2); };

const rangliste = [...stats.entries()].filter(([, s]) => s.punkte > 0)
  .sort(([, a], [, b]) => b.punkte - a.punkte || b.p1 - a.p1 || b.p2 - a.p2 || b.p3 - a.p3);
const rang = new Map(rangliste.map(([n], i) => [n, i + 1]));

const namen = new Set([...(DATA.players || []).filter((n) => !aliasKeys.has(n.toLowerCase())), ...stats.keys()]);
const spieler = [...namen].map((name) => {
  const karte = karten.get(name);
  const kopfDatei = [karte && karte.split('/').pop(), slug(name) + '.jpg'].filter(Boolean).map((f) => 'tafel/karten/av/' + f).find((f) => existsSync(f));
  const s = stats.get(name) || { punkte: 0, turniere: 0, p1: 0, p2: 0, p3: 0, p4: 0, p5: 0, p6: 0 };
  return {
    id: karte ? karte.split('/').pop().replace(/\.[a-z]+$/, '') : slug(name),
    name,
    spitzname: (S.nicknames || {})[name] || null,
    aliase: Object.entries(aliases).filter(([a, b]) => b === name && oeffentlich(a)).map(([a]) => a),
    karte: karte ? BASIS + 'tafel/karten/' + karte : null,
    kopf: kopfDatei ? BASIS + kopfDatei : null,
    punkte: s.punkte,
    rang: rang.get(name) || null,
    turniere: s.turniere,
    siege: s.p1,
    plaetze: { 1: s.p1, 2: s.p2, 3: s.p3, 4: s.p4, 5: s.p5, 6: s.p6 },
  };
}).sort((a, b) => (a.rang || 999) - (b.rang || 999) || a.name.localeCompare(b.name));

// Blind-Struktur der Tafel im Format der Tischregie (uhr.struktur)
const tafel = lies('tafel/index.html');
const lv = tafel.match(/const DEFAULT_LEVELS=\[[^\n]*\n([^\n]*)\n\];/);
const minuten = Number((tafel.match(/\bmin:(\d+)/) || [])[1]) || 25;
const stack = Number((tafel.match(/\bstack:(\d+)/) || [])[1]) || 25000;
const stufen = lv ? Function('return [' + lv[1] + ']')().map((l) => l.brk
  ? { art: 'pause', minuten: l.brk }
  : { art: 'spiel', small: l.sb, big: l.bb, ante: l.ante || 0, minuten }) : [];

const n = S.next || {};
const club = {
  hinweis: 'Automatisch erzeugt aus bluechipclub.de (index.html liga-data). Nicht von Hand ändern. Nur Spielpunkte, kein Geld.',
  erzeugt: new Date().toISOString(),
  einheit: S.unit || 'P',
  punkteregel: { platz: [1, 2, 3, 4, 5, 6].map((i) => Number(P['p' + i]) || 0), teilnahme: Number(P.teil) || 0 },
  naechstes: n.title ? { titel: n.title, datum: n.date || null, stack, struktur: stufen } : null,
  struktur: { stack, stufen },
  spieler,
  turniere,
};
writeFileSync('daten/club.json', JSON.stringify(club, null, 1) + '\n');
console.log(`club.json: ${spieler.length} Spieler, ${turniere.length} Turniere, ${stufen.length} Stufen`);
