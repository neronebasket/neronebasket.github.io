import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const testsRoot = dirname(fileURLToPath(import.meta.url));

test('un nuovo campionato appare nei dati e nella sitemap senza archivi CSV preesistenti', () => {
  const root = mkdtempSync(join(testsRoot, '_competition-fixture-'));
  try {
    for (const folder of ['scripts', 'data/players', 'content/news', 'public', 'lib']) mkdirSync(join(root, folder), { recursive: true });
    copyFileSync(join(testsRoot, '../scripts/build-data.mjs'), join(root, 'scripts/build-data.mjs'));
    writeFileSync(join(root, 'data/competitions.yaml'), 'current_season: 2027-28\nseasons:\n  - id: 2027-28\n    competitions:\n      - id: gold\n        name: Amatori Gold\n        teams: [nerone]\n      - id: silver\n        name: Amatori Silver\n        teams: [nerone]\n');
    writeFileSync(join(root, 'data/teams.yaml'), 'nerone:\n  name: Nerone Basket Anzio\n  short_name: Nerone\n');
    writeFileSync(join(root, 'data/players/example.yaml'), 'id: example\nname: Example\nbio: Test\n');
    writeFileSync(join(root, 'data/rosters.csv'), 'season,competition,team_id,player_id,number,role,active\n');
    execFileSync(process.execPath, [join(root, 'scripts/build-data.mjs')], { cwd: root });
    const generated = readFileSync(join(root, 'lib/generated-data.ts'), 'utf8');
    const sitemap = readFileSync(join(root, 'public/sitemap.xml'), 'utf8');
    assert.match(generated, /"id": "silver"/);
    assert.match(sitemap, /\/campionato\/silver\/28/);
    assert.match(sitemap, /\/partite\/gold\/28/);
  } finally {
    assert.ok(resolve(root).startsWith(`${resolve(testsRoot)}\\`) || resolve(root).startsWith(`${resolve(testsRoot)}/`));
    rmSync(root, { recursive: true, force: true });
  }
});

test('la stagione 2026/27 espone Platinum e Gold con i gironi comunicati', () => {
  const generated = readFileSync(join(testsRoot, '../lib/generated-data.ts'), 'utf8');
  const sitemap = readFileSync(join(testsRoot, '../public/sitemap.xml'), 'utf8');
  assert.match(generated, /"name": "Girone prima fase"/);
  assert.match(generated, /"name": "Girone Prime 3"/);
  assert.match(generated, /"team": "nerone-bounganvillae"/);
  assert.match(sitemap, /\/campionato\/platinum\/27/);
  assert.match(sitemap, /\/campionato\/gold\/27/);
  assert.match(sitemap, /\/partite\/platinum\/27/);
  assert.match(sitemap, /\/partite\/gold\/27/);
});

test('il calendario Gold 2026/27 contiene tutte le gare e le dieci partite del Nerone BGV', () => {
  const goldCsv = readFileSync(join(testsRoot, '../data/games/2026-27/gold.csv'), 'utf8');
  const rows = goldCsv.trim().split(/\r?\n/).slice(1);
  const regularSeason = rows.filter((row) => row.includes(',regular-season,'));
  const neroneBgvGames = regularSeason.filter((row) => row.includes('nerone-bounganvillae'));

  assert.equal(regularSeason.length, 30);
  assert.equal(neroneBgvGames.length, 10);
  assert.match(goldCsv, /2026-27-gold-164,2026-11-19,21:15,played,cor-basket-villa-flaminia,monteverde-parrots,51,53/);
  assert.match(goldCsv, /2026-27-gold-166,2027-02-01,21:30,scheduled,elite-roma-young,nerone-bounganvillae/);
  assert.match(goldCsv, /2026-27-gold-168,2026-12-02,21:30,played,nerone-bounganvillae,monteverde-parrots,42,48/);
  assert.match(goldCsv, /2026-27-gold-175,2027-01-29,21:45,scheduled,monteverde-parrots,r3-bombers/);
  assert.match(goldCsv, /2026-27-gold-178,2027-01-12,21:30,scheduled,nerone-bounganvillae,r3-bombers/);
  assert.match(goldCsv, /2026-27-gold-192,2027-03-13,16:00,scheduled,monteverde-parrots,elite-roma-young/);
  assert.match(goldCsv, /2026-27-gold-193,2027-03-05,21:45,scheduled,r3-bombers,nerone-bounganvillae/);
  assert.doesNotMatch(goldCsv, /2026-27-gold-2(?:6[2-9]|[7-8][0-9]|9[0-1])/);
});

test('il calendario Platinum 2026/27 contiene le sei partite del Nerone dopo il ritiro di Supernova', () => {
  const platinumCsv = readFileSync(join(testsRoot, '../data/games/2026-27/platinum.csv'), 'utf8');
  const rows = platinumCsv.trim().split(/\r?\n/).slice(1);
  const regularSeason = rows.filter((row) => row.includes(',regular-season,'));
  const neroneGames = regularSeason.filter((row) => /,nerone,|,nerone,,,/.test(row));

  assert.equal(regularSeason.length, 12);
  assert.equal(neroneGames.length, 6);
  assert.match(platinumCsv, /2026-27-platinum-nerone-g1,2026-12-22,21:30,scheduled,nerone,cavese-93-blu/);
  assert.match(platinumCsv, /2026-27-platinum-nerone-g3,2027-01-10,20:30,scheduled,nerone,delfino-basket-anzio/);
  assert.match(platinumCsv, /2026-27-platinum-nerone-g4,2026-12-19,20:30,scheduled,boys-90-fiumicino,nerone/);
  assert.doesNotMatch(platinumCsv, /supernova-fiumicino-a/);
  assert.ok(neroneGames.every((row) => !/,Giornata (?:2|7)$/.test(row)));
});

test('la classifica include le squadre del girone e riconosce le partite played', () => {
  const builder = readFileSync(join(testsRoot, '../scripts/build-data.mjs'), 'utf8');

  assert.match(builder, /group\.teams\?\.includes\(competition\.team\)/);
  assert.match(builder, /\['final', 'played'\]\.includes\(item\.status\)/);
});

test('la home seleziona una prossima partita distinta per Nerone e BGV', () => {
  const home = readFileSync(join(testsRoot, '../app/page.tsx'), 'utf8');

  assert.match(home, /isClubTeam\(game\.home_team\) \|\| isClubTeam\(game\.away_team\)/);
  assert.match(home, /clubTeams\.map/);
  assert.match(home, /upcoming\.find\(\(game\) => game\.home_team === clubTeam\.id \|\| game\.away_team === clubTeam\.id\)/);
});

test('Laboradoro ed Essence Academy sono disponibili come sponsor', () => {
  const club = readFileSync(join(testsRoot, '../app/club/page.tsx'), 'utf8');
  const generator = readFileSync(join(testsRoot, '../lib/graphic-generator.ts'), 'utf8');

  assert.match(club, /name: 'Laboradoro'/);
  assert.match(club, /name: 'Essence Academy'/);
  assert.match(generator, /id: 'laboradoro'/);
  assert.match(generator, /id: 'essence-academy'/);
  assert.ok(existsSync(join(testsRoot, '../public/assets/sponsors/laboradoro.png')));
  assert.ok(existsSync(join(testsRoot, '../public/assets/sponsors/essence.png')));
});

test('il generatore WEEK e RISULTATO usa i nuovi valori e loghi mono', () => {
  const component = readFileSync(join(testsRoot, '../components/graphic-generator.tsx'), 'utf8');
  const generator = readFileSync(join(testsRoot, '../lib/graphic-generator.ts'), 'utf8');
  const monoMappings = [
    ['evergreen-la-squad', 'ciampino_white.png'],
    ['cavese-93-blu', 'cavese.png'],
    ['cavese-93-bianco', 'cavese.png'],
    ['delfino-basket-anzio', 'delfino.png'],
    ['boys-90-fiumicino', 'boys.png'],
    ['supernova-fiumicino-a', 'fiumicino.png'],
    ['elite-roma-all-saints', 'ebr_as.png'],
    ['elite-roma-young', 'ebr_young.png'],
    ['cor-basket-villa-flaminia', 'villa_flaminia.png'],
    ['r3-bombers', 'bombers.png'],
    ['monteverde-parrots', 'parrots.png'],
  ];

  assert.match(component, /weekTitle: 'QUESTA SETTIMANA'/);
  assert.match(component, /sponsorId: 'laboradoro'/);
  assert.match(generator, /const title = 'QUESTA SETTIMANA'/);
  for (const [teamId, file] of monoMappings) {
    assert.match(generator, new RegExp(`id: '${teamId}'.*mono: '.*${file.replace('.', '\\.')}'`));
    assert.ok(existsSync(join(testsRoot, `../public/assets/teams/2026-27/mono_white/${file}`)));
  }
});

test('la condivisione usa una preview social dedicata su sfondo scuro', () => {
  const layout = readFileSync(join(testsRoot, '../app/layout.tsx'), 'utf8');

  assert.match(layout, /openGraph:[\s\S]*social-preview\.png/);
  assert.match(layout, /width: 1200/);
  assert.match(layout, /height: 630/);
  assert.match(layout, /card: 'summary_large_image'/);
  assert.ok(existsSync(join(testsRoot, '../public/assets/social-preview.png')));
});

test('Francesco Menichelli usa il cognome corretto nei dati e nel roster', () => {
  const player = readFileSync(join(testsRoot, '../data/players/francesco.yaml'), 'utf8');
  const roster = readFileSync(join(testsRoot, '../data/rosters.csv'), 'utf8');

  assert.match(player, /id: francesco-menichelli/);
  assert.match(player, /name: Francesco Menichelli/);
  assert.match(roster, /francesco-menichelli/);
  assert.doesNotMatch(`${player}\n${roster}`, /menicucci/i);
});

test('le partite sono ordinate per fasi finali, stagione regolare e amichevoli', () => {
  const gamesView = readFileSync(join(testsRoot, '../components/games-page-view.tsx'), 'utf8');
  const finals = gamesView.indexOf("id: 'finals'");
  const regularSeason = gamesView.indexOf("id: 'regular-season'");
  const friendly = gamesView.indexOf("id: 'friendly'");

  assert.ok(finals >= 0 && finals < regularSeason);
  assert.ok(regularSeason < friendly);
  assert.match(gamesView, /title: 'Fasi finali'.*game\.phase === 'final-four'.*game\.phase === 'play-in'/s);
});

test('il campo del Nerone usa il nome Quattro Casette in tutto il sito', () => {
  const sources = [
    '../data/teams.yaml',
    '../data/games/2025-26/platinum.csv',
    '../data/games/2026-27/platinum.csv',
    '../data/games/2026-27/gold.csv',
    '../app/club/page.tsx',
    '../components/graphic-generator.tsx',
    '../lib/generated-data.ts',
  ].map((path) => readFileSync(join(testsRoot, path), 'utf8')).join('\n');

  assert.match(sources, /Campo Quattro Casette/);
  assert.doesNotMatch(sources, /4\s*(?:k|c)asette/i);
});
