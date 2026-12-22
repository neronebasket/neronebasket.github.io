'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, CalendarDays, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { compareCalendarAppointments, DEFAULT_WEEK_DETAILS_GAP, DEFAULT_WEEK_HEADER_FONT_SIZES, DEFAULT_WEEK_MATCH_FONT_SIZES, drawGraphic, graphicSize, LOGOS, matchdayClubLogo, matchdayLogo, MATCHDAY_BACKGROUNDS, MATCHDAY_WHITE_LOGOS, resultCompetitionTitle, SPONSORS, type Appointment, type FullGameGraphic, type Glass, type GraphicState, type GraphicType, type UispDivision, type WeekFormat, type WeekMatch, type WeekMatchFontSizes } from '@/lib/graphic-generator';
import './graphic-generator.css';

export type SiteGame = {
  id: string; date: string; time: string; club: 'nerone' | 'nerone-bounganvillae';
  homeId: string; awayId: string; home: string; away: string; homeLogo: string; awayLogo: string;
  division: UispDivision; league: string; round: string; venue: string; address: string; homeScore: number | null; awayScore: number | null;
};

const TYPE_LABELS: Record<GraphicType, string> = { calendario: 'Calendario', week: 'Week', matchday: 'Matchday', risultato: 'Risultato', 'partita-completa': 'Partita completa' };
const UISP_DIVISION_OPTIONS = [{ value: 'platinum', label: 'UISP Platinum' }, { value: 'gold', label: 'UISP Gold' }];
const defaultWeekMatch: WeekMatch = {
  gameId: '', title: 'UISP Platinum', homeTeam: 'NERONE', awayTeam: 'SAMURAI',
  homeLogo: '/assets/logo-testo-bianco.png', awayLogo: '/assets/teams/2026-27/samurai.png',
  round: '', dateTime: 'MERCOLEDÌ 21 OTTOBRE, 21:00', address: 'Via Olimpica, 46B (Quattro Casette) Anzio (RM)',
};
const WEEK_MATCH_FONT_CONTROLS = [
  ['title', 'Font campionato', 80],
  ['round', 'Font giornata e avversaria', 64],
  ['dateTime', 'Font data e ora', 64],
  ['address', 'Font luogo', 64],
] as const;
const initialState: GraphicState = {
  type: 'calendario', month: 'OTTOBRE 2026', leftName: 'NERONE', rightName: 'NERONE BGV',
  appointments: [], calendarLeftX: 62, calendarRightX: 1020, calendarTopGap: 40, calendarMatchGap: 105,
  sponsor: 'maisondali', photo: '', subjectPhoto: '', photoX: 0, photoY: 0, photoZoom: 1,
  weekFormat: 'post', weekLayout: 'glass', weekTitle: 'QUESTA SETTIMANA', weekHeaderFontSizes: DEFAULT_WEEK_HEADER_FONT_SIZES, backgroundBlur: 0,
  weekPoster: { subject: '', x: 0, y: 0, zoom: 1, sponsorId: 'laboradoro', titleSize: 112, sponsorLabelSize: 22 },
  glasses: [
    { id: 'glass-sponsor', kind: 'sponsor', x: 58, y: 44, width: 964, height: 166, layer: 'front', sponsorId: 'laboradoro' },
    { id: 'glass-1', kind: 'match', x: 58, y: 240, width: 440, height: 500, layer: 'behind', match: defaultWeekMatch, fontSizes: DEFAULT_WEEK_MATCH_FONT_SIZES, detailsGap: DEFAULT_WEEK_DETAILS_GAP },
    { id: 'glass-2', kind: 'match', x: 568, y: 730, width: 440, height: 500, layer: 'front', match: defaultWeekMatch, fontSizes: DEFAULT_WEEK_MATCH_FONT_SIZES, detailsGap: DEFAULT_WEEK_DETAILS_GAP },
  ],
  homeTeam: 'NERONE', awayTeam: 'SAMURAI',
  homeLogo: '/assets/logo-testo-bianco.png', awayLogo: '/assets/teams/2026-27/samurai.png',
  competition: resultCompetitionTitle('platinum'), dateTime: 'Mercoledì 21 Ottobre, 21:00',
  address: 'Via Olimpica, 46B (Quattro Casette) Anzio (RM)', homeScore: '76', awayScore: '51', resultClubSide: 'home',
  resultLayout: 'photo', resultDivision: 'platinum', matchdayDivision: 'platinum',
  matchdayBackground: MATCHDAY_BACKGROUNDS.platinum, matchdaySubject: '', matchdayTeamName: 'NERONE BASKET ANZIO', matchdayPlayerName: 'NOME GIOCATORE',
  matchdayDate: '2026-10-21', matchdayTime: '21:00', matchdaySubjectX: 0, matchdaySubjectY: 0, matchdaySubjectZoom: 1,
  matchdayShadowX: 0, matchdayShadowY: 18, matchdayShadowWidth: 260, matchdayShadowHeight: 58,
  matchdayShadowBlur: 24, matchdayShadowOpacity: 57,
  fullGame: {
    gameId: '', homeTeam: 'Nerone', awayTeam: '', homeLogo: matchdayLogo('nerone'), awayLogo: '',
    league: '', round: '', date: '', time: '', venue: '', address: '',
    background: '#c80b1d', subject: '', subjectX: 0, subjectY: 0, subjectZoom: 1,
  },
};

function parseCsv(source: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let field = ''; let quoted = false;
  for (let i = 0; i < source.length; i++) {
    const char = source[i];
    if (char === '"' && quoted && source[i + 1] === '"') { field += '"'; i++; }
    else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { row.push(field); field = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && source[i + 1] === '\n') i++;
      row.push(field); if (row.some(cell => cell.trim())) rows.push(row);
      row = []; field = '';
    } else field += char;
  }
  row.push(field); if (row.some(cell => cell.trim())) rows.push(row);
  return rows;
}
function csvCell(value: string) { return `"${value.replaceAll('"', '""')}"`; }
function formattedDate(date: string) {
  const value = new Date(`${date}T12:00:00`);
  return Number.isNaN(value.getTime()) ? date : new Intl.DateTimeFormat('it-IT', { weekday: 'long', day: 'numeric', month: 'long' }).format(value);
}
function formattedDateTime(date: string, time: string) {
  return `${formattedDate(date)}, ${time || 'orario da definire'}`;
}
function weekMatchFromGame(game?: SiteGame): WeekMatch {
  if (!game) return { ...defaultWeekMatch, gameId: '', homeTeam: '', awayTeam: '', homeLogo: '', awayLogo: '', dateTime: '', address: '' };
  return {
    gameId: game.id, title: game.club === 'nerone-bounganvillae' ? 'UISP Gold' : 'UISP Platinum', homeTeam: game.home, awayTeam: game.away,
    homeLogo: game.homeLogo, awayLogo: game.awayLogo,
    round: game.round, dateTime: formattedDateTime(game.date, game.time).toLocaleUpperCase('it-IT'), address: game.address,
  };
}
function newId() { return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`; }
function gameAppointment(game: SiteGame): Appointment {
  const atHome = game.homeId === game.club;
  return { id: game.id, club: game.club, date: game.date, time: game.time, opponent: atHome ? game.away : game.home, atHome };
}
function fullGameFromSiteGame(game: SiteGame) {
  return {
    gameId: game.id, homeTeam: game.home, awayTeam: game.away,
    homeLogo: matchdayLogo(game.homeId), awayLogo: matchdayLogo(game.awayId),
    league: game.league, round: game.round === game.league ? '' : game.round,
    date: game.date, time: game.time, venue: game.venue, address: game.address,
  };
}
function Field({ label, value, onChange, placeholder, type = 'text' }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string }) {
  return <label className="gg-field"><span>{label}</span><input type={type} value={value} placeholder={placeholder} onChange={event => onChange(event.target.value)} /></label>;
}
function Select({ label, value, onChange, options, disabled = false }: { label: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[]; disabled?: boolean }) {
  return <label className="gg-field"><span>{label}</span><select value={value} disabled={disabled} onChange={event => onChange(event.target.value)}>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
}
function ColorField({ label, value, fallback = '#c80b1d', onChange }: { label: string; value: string; fallback?: string; onChange: (value: string) => void }) {
  return <div className="gg-field gg-color-field"><span>{label}</span><div className="gg-color-control"><input type="color" aria-label="Seleziona colore dello sfondo" value={/^#[0-9a-f]{6}$/i.test(value) ? value : fallback} onChange={event => onChange(event.target.value)} /><input type="text" aria-label="Colore dello sfondo HEX" inputMode="text" maxLength={7} value={value.toUpperCase()} onChange={event => onChange(event.target.value)} /></div></div>;
}
function RangeField({ label, value, min, max, step = 1, suffix = '', onChange }: { label: string; value: number; min: number; max: number; step?: number; suffix?: string; onChange: (value: number) => void }) {
  const setValue = (raw: string) => {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) onChange(Math.max(min, Math.min(max, parsed)));
  };
  return <label className="gg-field"><span>{label} · {value}{suffix}</span><div className="gg-range-control"><input type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))} /><input type="number" aria-label={`${label} valore numerico`} min={min} max={max} step={step} value={value} onChange={event => setValue(event.target.value)} /></div></label>;
}

export function GraphicGenerator({ games, teamLogos }: { games: SiteGame[]; teamLogos: { id: string; name: string; logo: string }[] }) {
  const [state, setState] = useState<GraphicState>(() => {
    const example = games.find(game => matchdayLogo(game.homeId) && matchdayLogo(game.awayId));
    return {
      ...initialState,
      glasses: initialState.glasses.map((glass, index) => glass.kind === 'match' ? { ...glass, match: weekMatchFromGame(games[index]) } : glass),
      fullGame: example ? { ...initialState.fullGame, ...fullGameFromSiteGame(example) } : initialState.fullGame,
    };
  });
  const [selectedGame, setSelectedGame] = useState('');
  const [message, setMessage] = useState('');
  const [renderedState, setRenderedState] = useState<GraphicState | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderId = useRef(0);
  const csvInput = useRef<HTMLInputElement>(null);
  const drag = useRef<{ id: string; dx: number; dy: number } | null>(null);
  const photoFile = useRef<File | null>(null);
  const photoVersion = useRef(0);
  const posterUploadVersion = useRef(0);
  const fullGameUploadVersion = useRef(0);
  const { width: canvasWidth, height: canvasHeight } = graphicSize(state.type, state.weekFormat);
  const ready = renderedState === state;
  const isWeekPoster = state.type === 'week' && state.weekLayout === 'poster';
  const isResultScoreboard = state.type === 'risultato' && state.resultLayout === 'scoreboard';
  const update = <K extends keyof GraphicState>(key: K, value: GraphicState[K]) => { setMessage(''); setState(current => ({ ...current, [key]: value })); };

  function updateWeekPoster(patch: Partial<GraphicState['weekPoster']>) {
    setMessage('');
    setState(current => ({ ...current, weekPoster: { ...current.weekPoster, ...patch } }));
  }
  function updateFullGame(patch: Partial<FullGameGraphic>) {
    setMessage('');
    setState(current => ({ ...current, fullGame: { ...current.fullGame, ...patch } }));
  }

  function pickFullGame(gameId: string) {
    const game = games.find(item => item.id === gameId);
    updateFullGame(game ? fullGameFromSiteGame(game) : { gameId: '' });
  }
  function updateTeam(side: 'home' | 'away', value: string) {
    setMessage('');
    setState(current => {
      const homeTeam = side === 'home' ? value : current.homeTeam;
      const awayTeam = side === 'away' ? value : current.awayTeam;
      const isNerone = (team: string) => /^nerone(?:$|[\s_-])/i.test(team.trim());
      const resultClubSide = isNerone(homeTeam) && !isNerone(awayTeam) ? 'home'
        : isNerone(awayTeam) && !isNerone(homeTeam) ? 'away' : 'none';
      if (current.type === 'matchday') {
        const previousTeam = side === 'home' ? current.homeTeam : current.awayTeam;
        const clubLogo = matchdayClubLogo(value);
        if (clubLogo || matchdayClubLogo(previousTeam)) {
          const logoKey = side === 'home' ? 'homeLogo' : 'awayLogo';
          return { ...current, homeTeam, awayTeam, resultClubSide, [logoKey]: clubLogo };
        }
      }
      return { ...current, homeTeam, awayTeam, resultClubSide };
    });
  }

  useEffect(() => {
    const id = ++renderId.current;
    const frame = document.createElement('canvas');
    drawGraphic(frame, state).then(() => {
      if (renderId.current !== id || !canvasRef.current) return;
      const target = canvasRef.current;
      target.width = frame.width; target.height = frame.height;
      target.getContext('2d')?.drawImage(frame, 0, 0);
      setRenderedState(state);
    }).catch(error => { if (renderId.current === id) setMessage(error instanceof Error ? error.message : 'Errore nella generazione.'); });
    return () => { renderId.current++; };
  }, [state]);

  function pickGame(gameId: string) {
    setSelectedGame(gameId);
    const game = games.find(item => item.id === gameId);
    if (!game) return;
    setMessage('');
    setState(current => ({ ...current,
      homeTeam: game.home, awayTeam: game.away,
      homeLogo: current.type === 'risultato' ? (LOGOS.find(logo => logo.id === game.homeId)?.mono || '') : current.type === 'matchday' ? matchdayLogo(game.homeId) : game.homeLogo,
      awayLogo: current.type === 'risultato' ? (LOGOS.find(logo => logo.id === game.awayId)?.mono || '') : current.type === 'matchday' ? matchdayLogo(game.awayId) : game.awayLogo,
      ...(current.type === 'risultato' ? {
        resultDivision: game.division,
        competition: game.league === 'Amichevole' ? 'AMICHEVOLE' : resultCompetitionTitle(game.division),
      } : {}),
      ...(current.type === 'matchday' ? {
        matchdayDivision: game.division,
        matchdayBackground: current.matchdayDivision === game.division ? current.matchdayBackground : MATCHDAY_BACKGROUNDS[game.division],
      } : {}),
      dateTime: formattedDateTime(game.date, game.time),
      address: game.address, homeScore: game.homeScore == null ? current.homeScore : String(game.homeScore),
      awayScore: game.awayScore == null ? current.awayScore : String(game.awayScore),
      resultClubSide: game.homeId === game.club ? 'home' : game.awayId === game.club ? 'away' : 'none',
      matchdayTeamName: game.club === 'nerone-bounganvillae' ? 'NERONE BGV' : 'NERONE BASKET ANZIO',
      matchdayDate: game.date, matchdayTime: game.time,
    }));
  }
  function updateResultDivision(division: UispDivision) {
    setMessage('');
    setState(current => ({ ...current, resultDivision: division, competition: resultCompetitionTitle(division) }));
  }
  function updateMatchdayDivision(division: UispDivision) {
    setMessage('');
    setState(current => ({ ...current, matchdayDivision: division, matchdayBackground: MATCHDAY_BACKGROUNDS[division] }));
  }
  function importMonth() {
    const month = state.month.trim().toLocaleLowerCase('it-IT');
    const filtered = games.filter(game => {
      const date = new Date(`${game.date}T12:00:00`);
      return !Number.isNaN(date.getTime()) && new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric' }).format(date).toLocaleLowerCase('it-IT') === month;
    }).sort(compareCalendarAppointments);
    const limited = filtered.filter((game, index, all) => all.slice(0, index).filter(previous => previous.club === game.club).length < 6);
    update('appointments', limited.map(gameAppointment));
    setMessage(filtered.length > limited.length ? `${limited.length} partite importate. ${filtered.length - limited.length} non entrano nella grafica: crea un secondo calendario per quelle partite.` : filtered.length ? `${filtered.length} partite importate dal calendario.` : 'Nessuna partita trovata per questo mese nel calendario del sito.');
  }
  function downloadCsv() {
    const head = ['club', 'date', 'time', 'opponent', 'at_home'];
    const rows = games.map(game => { const a = gameAppointment(game); return [a.club, a.date, a.time, a.opponent, a.atHome ? 'true' : 'false']; });
    const csv = [head, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'calendario-nerone-2026-27.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function uploadCsv(file?: File) {
    if (!file) return;
    const rows = parseCsv(await file.text());
    const header = rows.shift()?.map(cell => cell.trim().toLowerCase().replace(/^\ufeff/, '')) ?? [];
    const col = (row: string[], name: string) => row[header.indexOf(name)]?.trim() ?? '';
    if (!header.includes('date') || (!header.includes('opponent') && !header.includes('home_team'))) {
      setMessage('CSV non riconosciuto: servono date e opponent, oppure le colonne del calendario del sito.'); return;
    }
    const appointments = rows.map(row => {
      const club = col(row, 'club') || (col(row, 'home_team').startsWith('nerone') ? col(row, 'home_team') : col(row, 'away_team'));
      if (club !== 'nerone' && club !== 'nerone-bounganvillae') return null;
      const atHome = header.includes('at_home') ? /^(true|1|si|sì|casa)$/i.test(col(row, 'at_home')) : col(row, 'home_team') === club;
      return { id: newId(), club, date: col(row, 'date'), time: col(row, 'time'), opponent: col(row, 'opponent') || (atHome ? col(row, 'away_team') : col(row, 'home_team')), atHome } satisfies Appointment;
    }).filter((a): a is Appointment => a !== null).sort(compareCalendarAppointments);
    const limited = appointments.filter((a, index, all) => all.slice(0, index).filter(previous => previous.club === a.club).length < 6);
    update('appointments', limited);
    setMessage(appointments.length > limited.length ? `${limited.length} appuntamenti importati. ${appointments.length - limited.length} non entrano nella grafica: crea un secondo calendario.` : `${limited.length} appuntamenti importati dal CSV.`);
    if (csvInput.current) csvInput.current.value = '';
  }
  async function uploadPhoto(file?: File) {
    if (!file) return;
    if (!file.type.startsWith('image/')) { setMessage('Seleziona un file immagine.'); return; }
    const version = ++photoVersion.current;
    photoFile.current = file;
    const reader = new FileReader();
    reader.onload = () => { if (version === photoVersion.current) { setMessage(''); setState(current => ({ ...current, photo: String(reader.result ?? ''), subjectPhoto: '' })); } };
    reader.readAsDataURL(file);
  }
  function uploadPlayerPng(file?: File, target: 'matchday' | 'fullGame' = 'matchday') {
    if (!file) return;
    if (file.type !== 'image/png' && (file.type || !/\.png$/i.test(file.name))) {
      setMessage('Carica un file PNG già scontornato.');
      return;
    }
    const version = target === 'fullGame' ? ++fullGameUploadVersion.current : 0;
    const reader = new FileReader();
    reader.onload = () => {
      const subject = String(reader.result ?? '');
      if (target === 'matchday') update('matchdaySubject', subject);
      else if (version === fullGameUploadVersion.current) updateFullGame({ subject });
    };
    reader.onerror = () => {
      if (target === 'matchday' || version === fullGameUploadVersion.current) setMessage('Impossibile leggere il PNG del giocatore.');
    };
    reader.readAsDataURL(file);
  }
  async function uploadSubject(file?: File) {
    if (!file) return;
    if (file.type !== 'image/png') { setMessage('Carica un PNG trasparente.'); return; }
    if (!photoFile.current) { setMessage('Carica prima la foto di sfondo.'); return; }
    const version = photoVersion.current;
    try {
      const [source, cutout] = await Promise.all([createImageBitmap(photoFile.current), createImageBitmap(file)]);
      const sameSize = source.width === cutout.width && source.height === cutout.height;
      source.close(); cutout.close();
      if (!sameSize) { setMessage('Il PNG del soggetto deve avere le stesse dimensioni della foto originale.'); return; }
      const reader = new FileReader();
      reader.onload = () => { if (version === photoVersion.current) { setMessage('Ritaglio del soggetto caricato.'); setState(current => ({ ...current, subjectPhoto: String(reader.result ?? '') })); } };
      reader.readAsDataURL(file);
    } catch { setMessage('Impossibile leggere il PNG del soggetto.'); }
  }
  function uploadWeekPosterSubject(file?: File) {
    if (!file) return;
    if (file.type !== 'image/png' && (file.type || !/\.png$/i.test(file.name))) {
      setMessage('Per il Poster Week carica un PNG già scontornato.');
      return;
    }
    const version = ++posterUploadVersion.current;
    const reader = new FileReader();
    reader.onload = () => {
      if (version === posterUploadVersion.current) updateWeekPoster({ subject: String(reader.result ?? '') });
    };
    reader.onerror = () => {
      if (version === posterUploadVersion.current) setMessage('Impossibile leggere il PNG dei giocatori.');
    };
    reader.readAsDataURL(file);
  }
  function changeWeekFormat(format: WeekFormat) {
    setState(current => {
      if (current.weekFormat === format) return current;
      const fromHeight = current.weekFormat === 'story' ? 1920 : 1350;
      const toHeight = format === 'story' ? 1920 : 1350;
      return { ...current, weekFormat: format, glasses: current.glasses.map(glass => ({
        ...glass, y: glass.kind === 'sponsor' ? 44
          : Math.round(Math.min(toHeight - glass.height, glass.y * toHeight / fromHeight)),
      })) };
    });
  }
  function downloadPng() {
    if (!ready || !canvasRef.current) return;
    canvasRef.current.toBlob(blob => {
      if (!blob) { setMessage('Download non riuscito.'); return; }
      const url = URL.createObjectURL(blob);
      const layoutSuffix = state.type === 'week' ? `${isWeekPoster ? '-poster' : ''}-${state.weekFormat}` : isResultScoreboard ? '-senza-foto' : '';
      const a = document.createElement('a'); a.href = url; a.download = `nerone-${state.type}${layoutSuffix}-${Date.now()}.png`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  }
  function updateAppointment(id: string, patch: Partial<Appointment>) {
    if (patch.club && state.appointments.filter(item => item.club === patch.club && item.id !== id).length >= 6) { setMessage('Questa colonna contiene già 6 partite.'); return; }
    update('appointments', state.appointments.map(item => item.id === id ? { ...item, ...patch } : item));
  }
  function updateGlass(id: string, patch: Partial<Pick<Glass, 'x' | 'y' | 'width' | 'height' | 'layer'> & { detailsGap: number }>) {
    setState(current => ({ ...current, glasses: current.glasses.map(item => {
      if (item.id !== id) return item;
      const next = { ...item, ...patch };
      const height = current.weekFormat === 'story' ? 1920 : 1350;
      return { ...next, x: Math.max(0, Math.min(1080 - next.width, next.x)), y: Math.max(0, Math.min(height - next.height, next.y)) };
    }) }));
  }
  function updateGlassMatch(id: string, patch: Partial<WeekMatch>) {
    setMessage('');
    setState(current => ({ ...current, glasses: current.glasses.map(item => item.id === id && item.kind === 'match' ? { ...item, match: { ...item.match, ...patch } } : item) }));
  }
  function updateGlassFont(id: string, key: keyof WeekMatchFontSizes, value: number) {
    setState(current => ({ ...current, glasses: current.glasses.map(glass =>
      glass.id === id && glass.kind === 'match'
        ? { ...glass, fontSizes: { ...glass.fontSizes, [key]: value } }
        : glass,
    ) }));
  }
  function pickWeekGame(id: string, gameId: string) {
    const game = games.find(item => item.id === gameId);
    if (!game) { updateGlassMatch(id, { gameId: '' }); return; }
    setMessage('');
    setState(current => ({ ...current, glasses: current.glasses.map(item => item.id === id && item.kind === 'match' ? { ...item, match: weekMatchFromGame(game) } : item) }));
  }
  function changeGlassSponsor(id: string, sponsorId: string) {
    setState(current => ({ ...current, glasses: current.glasses.map(item => item.id === id && item.kind === 'sponsor' ? { ...item, sponsorId } : item) }));
  }
  function addGlass() {
    const game = games.find(item => !state.glasses.some(glass => glass.kind === 'match' && glass.match.gameId === item.id));
    const lowerY = state.weekFormat === 'story' ? 1038 : 730;
    const upperY = state.weekFormat === 'story' ? 341 : 240;
    const slots = [{ x: 58, y: upperY }, { x: 568, y: upperY }, { x: 58, y: lowerY }, { x: 568, y: lowerY }];
    const position = slots.find(slot => !state.glasses.some(glass => Math.abs(glass.x - slot.x) < 200 && Math.abs(glass.y - slot.y) < 200)) ?? { x: 320, y: 420 };
    setMessage('');
    setState(current => ({ ...current, glasses: [...current.glasses, {
      id: newId(), kind: 'match', ...position, width: 440, height: 500, layer: 'front',
      match: weekMatchFromGame(game), fontSizes: DEFAULT_WEEK_MATCH_FONT_SIZES, detailsGap: DEFAULT_WEEK_DETAILS_GAP,
    }] }));
  }
  function pointerPosition(event: React.PointerEvent<HTMLCanvasElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    return { x: (event.clientX - bounds.left) * canvasWidth / bounds.width, y: (event.clientY - bounds.top) * canvasHeight / bounds.height };
  }
  function pointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (state.type !== 'week' || isWeekPoster) return;
    const p = pointerPosition(event);
    const found = [...state.glasses].reverse().find(g => p.x >= g.x && p.x <= g.x + g.width && p.y >= g.y && p.y <= g.y + g.height);
    if (found) { drag.current = { id: found.id, dx: p.x - found.x, dy: p.y - found.y }; event.currentTarget.setPointerCapture(event.pointerId); }
  }
  function pointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    if (!drag.current) return;
    const p = pointerPosition(event); const active = drag.current;
    setState(current => ({ ...current, glasses: current.glasses.map(g => g.id === active.id ? { ...g, x: Math.round(Math.max(0, Math.min(1080 - g.width, p.x - active.dx))), y: Math.round(Math.max(0, Math.min(canvasHeight - g.height, p.y - active.dy))) } : g) }));
  }

  const matchdayHomeClubLogo = matchdayClubLogo(state.homeTeam);
  const matchdayAwayClubLogo = matchdayClubLogo(state.awayTeam);
  const whiteLogoOptions = [{ value: '', label: 'Nessuno' }, ...MATCHDAY_WHITE_LOGOS.map(item => ({ value: item.logo, label: item.name }))];
  const fullGame = state.fullGame;
  const fullGameHomeClubLogo = matchdayClubLogo(fullGame.homeTeam);
  const fullGameAwayClubLogo = matchdayClubLogo(fullGame.awayTeam);
  const logoOptions = state.type === 'matchday'
    ? MATCHDAY_WHITE_LOGOS.map(item => ({ value: item.logo, label: item.name }))
    : state.type === 'risultato'
    ? LOGOS.filter(item => item.mono).map(item => ({ value: item.mono, label: item.name }))
      .filter((item, index, all) => all.findIndex(candidate => candidate.value === item.value) === index)
    : [{ value: '/assets/logo-testo-bianco.png', label: isWeekPoster ? 'Nerone · nero' : 'Nerone · bianco' }, { value: '/assets/logo-bianco.png', label: 'Nerone · simbolo' }, { value: '/assets/bgv-bianco.png', label: 'Nerone BGV · simbolo' }, ...teamLogos.map(item => ({ value: item.logo, label: isWeekPoster && item.id === 'nerone-bounganvillae' ? 'Nerone BGV · nero' : item.name }))]
      .filter((item, index, all) => all.findIndex(candidate => candidate.value === item.value) === index);
  const nextClub: Appointment['club'] | null = state.appointments.filter(a => a.club === 'nerone').length < 6 ? 'nerone' : state.appointments.filter(a => a.club === 'nerone-bounganvillae').length < 6 ? 'nerone-bounganvillae' : null;
  const sponsorOptions = SPONSORS.map(item => ({ value: item.id, label: item.name }));
  return <main className="gg">
    <header className="gg-top"><div><span className="gg-mark">N / B</span><div><p>NERONE BASKET ANZIO · STAGIONE 26/27</p><h1>Graphic Generator</h1></div></div><span className="gg-top-badge">Studio social</span></header>
    <div className="gg-shell">
      <div className="gg-editor">
        <div className="gg-intro"><p className="gg-eyebrow">01 / SCEGLI IL FORMATO</p><h2>Crea la grafica</h2><p>Compila i contenuti, controlla l’anteprima e scarica il post pronto per Instagram.</p></div>
        <div className="gg-types" role="group" aria-label="Tipo di grafica">{(Object.keys(TYPE_LABELS) as GraphicType[]).map(type => <button key={type} type="button" className={state.type === type ? 'active' : ''} onClick={() => { setSelectedGame(''); setMessage(''); setState(current => ({ ...current, type, sponsor: type === 'calendario' ? 'maisondali' : type === 'matchday' ? 'superette' : type === 'risultato' ? 'silviomarsili' : current.sponsor, homeTeam: type === 'risultato' || type === 'matchday' ? 'NERONE' : current.homeTeam, awayTeam: type === 'risultato' ? 'CIAMPINO' : type === 'week' || type === 'matchday' ? 'SAMURAI' : current.awayTeam, homeLogo: type === 'risultato' ? '/assets/teams/2026-27/mono_white/nerone_white_text.png' : type === 'matchday' ? matchdayLogo('nerone') : '/assets/logo-testo-bianco.png', awayLogo: type === 'risultato' ? '/assets/teams/2026-27/mono_white/ciampino_white.png' : type === 'matchday' ? '' : '/assets/teams/2026-27/samurai.png', resultClubSide: type === 'risultato' ? 'home' : current.resultClubSide })); }}>{TYPE_LABELS[type]}</button>)}</div>

        <Fragment key={state.type}>

        {state.type === 'week' && <section className="gg-panel">
          <div className="gg-panel-head"><span>01</span><h3>Formato Week</h3></div>
          <div className="gg-format-choice" role="group" aria-label="Formato Week">
            <button type="button" className={state.weekFormat === 'post' ? 'active' : ''} aria-pressed={state.weekFormat === 'post'} onClick={() => changeWeekFormat('post')}>Post <small>1080 × 1350</small></button>
            <button type="button" className={state.weekFormat === 'story' ? 'active' : ''} aria-pressed={state.weekFormat === 'story'} onClick={() => changeWeekFormat('story')}>Storia <small>1080 × 1920</small></button>
          </div>
          <div className="gg-format-choice gg-sliders" role="group" aria-label="Layout Week">
            <button type="button" className={!isWeekPoster ? 'active' : ''} aria-pressed={!isWeekPoster} onClick={() => update('weekLayout', 'glass')}>Glass <small>Riquadri sovrapposti alla foto</small></button>
            <button type="button" className={isWeekPoster ? 'active' : ''} aria-pressed={isWeekPoster} onClick={() => update('weekLayout', 'poster')}>Poster <small>Fascia diagonale e schede partita</small></button>
          </div>
        </section>}

        {state.type === 'calendario' ? <>
          <section className="gg-panel"><div className="gg-panel-head"><span>01</span><h3>Intestazione</h3></div><div className="gg-grid"><Field label="Mese e anno" value={state.month} onChange={value => update('month', value)} placeholder="OTTOBRE 2026" /><Field label="Squadra sinistra" value={state.leftName} onChange={value => update('leftName', value)} /><Field label="Squadra destra" value={state.rightName} onChange={value => update('rightName', value)} /></div></section>
          <section className="gg-panel"><div className="gg-panel-head"><span>02</span><h3>Posizione partite</h3></div><p className="gg-help">Regola le due colonne separatamente e scegli la distanza dall’intestazione e tra gli appuntamenti. Puoi scrivere il valore esatto accanto a ogni slider.</p><div className="gg-grid gg-sliders"><RangeField label="X colonna sinistra" value={state.calendarLeftX} min={40} max={420} suffix=" px" onChange={value => update('calendarLeftX', value)} /><RangeField label="X colonna destra" value={state.calendarRightX} min={660} max={1040} suffix=" px" onChange={value => update('calendarRightX', value)} /><RangeField label="Distanza dall’intestazione" value={state.calendarTopGap} min={15} max={180} suffix=" px" onChange={value => update('calendarTopGap', value)} /><RangeField label="Spazio tra le partite" value={state.calendarMatchGap} min={70} max={150} suffix=" px" onChange={value => update('calendarMatchGap', value)} /></div></section>
          <section className="gg-panel"><div className="gg-panel-head"><span>03</span><h3>Appuntamenti</h3></div><p className="gg-help">Inserisci le partite a mano, importa il mese dal sito o carica un CSV. Fino a 6 appuntamenti per colonna mantengono la grafica leggibile.</p><div className="gg-actions"><button type="button" onClick={importMonth}><CalendarDays size={16} /> Importa mese dal sito</button><button type="button" onClick={downloadCsv}><ArrowDownToLine size={16} /> Scarica CSV sito</button><label className="gg-csv-upload">Carica CSV<input ref={csvInput} type="file" accept=".csv,text/csv" onChange={event => uploadCsv(event.target.files?.[0])} /></label></div>
            {state.appointments.map((item, index) => <div className="gg-appointment" key={item.id}><div className="gg-row-title"><strong>Partita {index + 1}</strong><button type="button" aria-label={`Elimina partita ${index + 1}`} onClick={() => update('appointments', state.appointments.filter(a => a.id !== item.id))}><Trash2 size={17} /></button></div><div className="gg-grid"><Select label="Squadra" value={item.club} onChange={value => updateAppointment(item.id, { club: value as Appointment['club'] })} options={[{ value: 'nerone', label: state.leftName }, { value: 'nerone-bounganvillae', label: state.rightName }]} /><Field label="Data" type="date" value={item.date} onChange={value => updateAppointment(item.id, { date: value })} /><Field label="Ora" type="time" value={item.time} onChange={value => updateAppointment(item.id, { time: value })} /><Field label="Avversaria" value={item.opponent} onChange={value => updateAppointment(item.id, { opponent: value })} /><Select label="Campo" value={item.atHome ? 'home' : 'away'} onChange={value => updateAppointment(item.id, { atHome: value === 'home' })} options={[{ value: 'home', label: 'Casa' }, { value: 'away', label: 'Trasferta' }]} /></div></div>)}
            <button className="gg-add" type="button" disabled={!nextClub} onClick={() => { if (nextClub) update('appointments', [...state.appointments, { id: newId(), club: nextClub, date: '', time: '21:00', opponent: '', atHome: true }]); }}><Plus size={17} /> Aggiungi partita</button>
          </section>
        </> : state.type === 'matchday' ? <>
          <section className="gg-panel"><div className="gg-panel-head"><span>01</span><h3>Partita</h3></div>
            <p className="gg-help">MATCHDAY usa direttamente i PNG caricati nella cartella mono_white, senza conversioni automatiche.</p>
            <div className="gg-grid">
              <Select label="Prendi dal calendario" value={selectedGame} onChange={pickGame} options={[{ value: '', label: 'Seleziona una partita' }, ...games.map(game => ({ value: game.id, label: `${game.date} · ${game.home} – ${game.away}` }))]} />
              <Field label="Nome squadra in alto" value={state.matchdayTeamName} onChange={value => update('matchdayTeamName', value)} />
              <Field label="Squadra di casa" value={state.homeTeam} onChange={value => updateTeam('home', value)} />
              <Field label="Squadra ospite" value={state.awayTeam} onChange={value => updateTeam('away', value)} />
              <Select label="Logo bianco casa" value={matchdayHomeClubLogo || state.homeLogo} disabled={Boolean(matchdayHomeClubLogo)} onChange={value => update('homeLogo', value)} options={[{ value: '', label: 'Nessuno' }, ...logoOptions]} />
              <Select label="Logo bianco ospite" value={matchdayAwayClubLogo || state.awayLogo} disabled={Boolean(matchdayAwayClubLogo)} onChange={value => update('awayLogo', value)} options={[{ value: '', label: 'Nessuno' }, ...logoOptions]} />
            </div>
          </section>
          <section className="gg-panel"><div className="gg-panel-head"><span>02</span><h3>Dettagli</h3></div>
            <div className="gg-grid">
              <Field label="Data" type="date" value={state.matchdayDate} onChange={value => update('matchdayDate', value)} />
              <Field label="Ora" type="time" value={state.matchdayTime} onChange={value => update('matchdayTime', value)} />
              <Field label="Luogo" value={state.address} onChange={value => update('address', value)} />
              <Field label="Nome giocatore" value={state.matchdayPlayerName} onChange={value => update('matchdayPlayerName', value)} />
            </div>
          </section>
          <section className="gg-panel"><div className="gg-panel-head"><span>03</span><h3>Sfondo e giocatore</h3></div>
            <div className="gg-grid">
              <Select label="Campionato" value={state.matchdayDivision} onChange={value => updateMatchdayDivision(value as UispDivision)} options={UISP_DIVISION_OPTIONS} />
              <ColorField label="Colore dello sfondo" value={state.matchdayBackground} fallback={MATCHDAY_BACKGROUNDS[state.matchdayDivision]} onChange={value => update('matchdayBackground', value)} />
            </div>
            <label className="gg-upload gg-matchday-upload"><ImagePlus size={22} /><span>{state.matchdaySubject ? 'Sostituisci PNG del giocatore' : 'Carica PNG del giocatore'}</span><small>Immagine già scontornata · resta nel browser</small><input type="file" accept="image/png" onChange={event => { uploadPlayerPng(event.target.files?.[0]); event.target.value = ''; }} /></label>
            {state.matchdaySubject && <button className="gg-remove-image" type="button" onClick={() => update('matchdaySubject', '')}>Rimuovi giocatore</button>}
            <div className="gg-grid gg-sliders">
              <RangeField label="Posizione orizzontale" value={state.matchdaySubjectX} min={-280} max={280} suffix=" px" onChange={value => update('matchdaySubjectX', value)} />
              <RangeField label="Posizione verticale" value={state.matchdaySubjectY} min={-300} max={300} suffix=" px" onChange={value => update('matchdaySubjectY', value)} />
              <RangeField label="Dimensione giocatore" value={state.matchdaySubjectZoom} min={0.5} max={2} step={0.05} onChange={value => update('matchdaySubjectZoom', value)} />
            </div>
            <div className="gg-matchday-shadow"><h4>Ombra a terra</h4><p>Un solo ovale sotto il PNG. Regolalo guardando l’anteprima.</p>
              <div className="gg-grid gg-sliders">
                <RangeField label="Posizione orizzontale" value={state.matchdayShadowX} min={-250} max={250} suffix=" px" onChange={value => update('matchdayShadowX', value)} />
                <RangeField label="Posizione verticale" value={state.matchdayShadowY} min={-100} max={120} suffix=" px" onChange={value => update('matchdayShadowY', value)} />
                <RangeField label="Larghezza" value={state.matchdayShadowWidth} min={80} max={550} step={2} suffix=" px" onChange={value => update('matchdayShadowWidth', value)} />
                <RangeField label="Altezza" value={state.matchdayShadowHeight} min={10} max={120} step={2} suffix=" px" onChange={value => update('matchdayShadowHeight', value)} />
                <RangeField label="Sfocatura" value={state.matchdayShadowBlur} min={0} max={50} suffix=" px" onChange={value => update('matchdayShadowBlur', value)} />
                <RangeField label="Opacità" value={state.matchdayShadowOpacity} min={0} max={100} suffix="%" onChange={value => update('matchdayShadowOpacity', value)} />
              </div>
            </div>
          </section>
        </> : state.type === 'partita-completa' ? <>
          <section className="gg-panel">
            <div className="gg-panel-head"><h3>Partita e loghi</h3></div>
            <div className="gg-grid">
              <Select label="Prendi dal calendario" value={fullGame.gameId} onChange={pickFullGame} options={[{ value: '', label: 'Compila manualmente' }, ...games.map(game => ({ value: game.id, label: `${game.date} · ${game.home} – ${game.away}` }))]} />
              <Field label="Campionato" value={fullGame.league} onChange={league => updateFullGame({ league })} />
              <Field label="Squadra di casa" value={fullGame.homeTeam} onChange={homeTeam => updateFullGame({ homeTeam })} />
              <Field label="Squadra ospite" value={fullGame.awayTeam} onChange={awayTeam => updateFullGame({ awayTeam })} />
              <Select label="Logo bianco casa" value={fullGameHomeClubLogo || fullGame.homeLogo} disabled={Boolean(fullGameHomeClubLogo)} onChange={homeLogo => updateFullGame({ homeLogo })} options={whiteLogoOptions} />
              <Select label="Logo bianco ospite" value={fullGameAwayClubLogo || fullGame.awayLogo} disabled={Boolean(fullGameAwayClubLogo)} onChange={awayLogo => updateFullGame({ awayLogo })} options={whiteLogoOptions} />
              <Field label="Giornata" value={fullGame.round} placeholder="Es. 3" onChange={round => updateFullGame({ round })} />
              <Field label="Campo" value={fullGame.venue} onChange={venue => updateFullGame({ venue })} />
              <Field label="Data" type="date" value={fullGame.date} onChange={date => updateFullGame({ date })} />
              <Field label="Ora" type="time" value={fullGame.time} onChange={time => updateFullGame({ time })} />
              <Field label="Indirizzo" value={fullGame.address} onChange={address => updateFullGame({ address })} />
            </div>
          </section>
          <section className="gg-panel">
            <div className="gg-panel-head"><h3>Sfondo e mezzo busto</h3></div>
            <div className="gg-grid"><ColorField label="Colore dello sfondo" value={fullGame.background} onChange={background => updateFullGame({ background })} /></div>
            <label className="gg-upload gg-matchday-upload">
              <ImagePlus size={22} /><span>{fullGame.subject ? 'Sostituisci PNG del giocatore' : 'Carica PNG del giocatore'}</span>
              <small>Mezzo busto scontornato su sfondo trasparente</small>
              <input type="file" accept="image/png,.png" onChange={event => { uploadPlayerPng(event.target.files?.[0], 'fullGame'); event.target.value = ''; }} />
            </label>
            {fullGame.subject && <button className="gg-remove-image" type="button" onClick={() => { fullGameUploadVersion.current++; updateFullGame({ subject: '' }); }}>Rimuovi giocatore</button>}
            <div className="gg-grid gg-sliders">
              <RangeField label="Posizione orizzontale" value={fullGame.subjectX} min={-440} max={440} suffix=" px" onChange={subjectX => updateFullGame({ subjectX })} />
              <RangeField label="Posizione verticale" value={fullGame.subjectY} min={-1200} max={1200} suffix=" px" onChange={subjectY => updateFullGame({ subjectY })} />
              <RangeField label="Dimensione giocatore" value={fullGame.subjectZoom} min={0.5} max={2.75} step={0.05} onChange={subjectZoom => updateFullGame({ subjectZoom })} />
            </div>
          </section>
        </> : <>
          {state.type === 'risultato' && <section className="gg-panel"><div className="gg-panel-head"><span>01</span><h3>Partita</h3></div><div className="gg-grid"><Select label="Prendi dal calendario" value={selectedGame} onChange={pickGame} options={[{ value: '', label: 'Seleziona una partita' }, ...games.map(game => ({ value: game.id, label: `${game.date} · ${game.home} – ${game.away}` }))]} /><Field label="Squadra di casa" value={state.homeTeam} onChange={value => updateTeam('home', value)} /><Field label="Squadra ospite" value={state.awayTeam} onChange={value => updateTeam('away', value)} /><Select label="Logo casa" value={state.homeLogo} onChange={value => update('homeLogo', value)} options={[{ value: '', label: 'Nessuno' }, ...logoOptions]} /><Select label="Logo ospite" value={state.awayLogo} onChange={value => update('awayLogo', value)} options={[{ value: '', label: 'Nessuno' }, ...logoOptions]} /><Select label="Squadra Nerone (numero pieno)" value={state.resultClubSide} onChange={value => update('resultClubSide', value as GraphicState['resultClubSide'])} options={[{ value: 'home', label: 'In casa' }, { value: 'away', label: 'In trasferta' }, { value: 'none', label: 'Nessuna delle due' }]} /></div></section>}
          {state.type === 'risultato' && <section className="gg-panel">
            <div className="gg-panel-head"><span>02</span><h3>Layout e punteggi</h3></div>
            <div className="gg-format-choice" role="group" aria-label="Layout Risultato">
              <button type="button" className={!isResultScoreboard ? 'active' : ''} aria-pressed={!isResultScoreboard} onClick={() => update('resultLayout', 'photo')}>Con foto</button>
              <button type="button" className={isResultScoreboard ? 'active' : ''} aria-pressed={isResultScoreboard} onClick={() => update('resultLayout', 'scoreboard')}>Senza foto</button>
            </div>
            <div className="gg-grid gg-sliders">
              <Select label="Campionato" value={state.resultDivision} onChange={value => updateResultDivision(value as UispDivision)} options={UISP_DIVISION_OPTIONS} />
              <Field label="Intestazione" value={state.competition} onChange={value => update('competition', value)} />
              <Field label="Punti casa" value={state.homeScore} onChange={value => update('homeScore', value.replace(/\D/g, '').slice(0, 3))} />
              <Field label="Punti ospite" value={state.awayScore} onChange={value => update('awayScore', value.replace(/\D/g, '').slice(0, 3))} />
            </div>
          </section>}
          {!isWeekPoster && !isResultScoreboard && <section className="gg-panel"><div className="gg-panel-head"><span>{state.type === 'week' ? '02' : '03'}</span><h3>Immagine</h3></div><label className="gg-upload"><ImagePlus size={22} /><span>{state.photo ? 'Sostituisci immagine' : 'Carica immagine di sfondo'}</span><small>JPG, PNG o WebP · resta nel browser</small><input type="file" accept="image/*" onChange={event => uploadPhoto(event.target.files?.[0])} /></label><div className="gg-grid gg-sliders"><RangeField label="Spostamento orizzontale" value={state.photoX} min={-100} max={100} onChange={value => update('photoX', value)} /><RangeField label="Spostamento verticale" value={state.photoY} min={-100} max={100} onChange={value => update('photoY', value)} /><RangeField label="Zoom" value={state.photoZoom} min={1} max={2} step={0.05} onChange={value => update('photoZoom', value)} />{state.type === 'week' && <RangeField label="Sfocatura sfondo" value={state.backgroundBlur} min={0} max={12} suffix=" px" onChange={value => update('backgroundBlur', value)} />}</div></section>}
        </>}

        {state.type === 'week' && (isWeekPoster ? <section className="gg-panel">
          <div className="gg-panel-head"><span>02</span><h3>Giocatori e sponsor</h3></div>
          <label className="gg-upload">
            <ImagePlus size={22} /><span>{state.weekPoster.subject ? 'Sostituisci PNG dei giocatori' : 'Carica PNG dei giocatori'}</span>
            <small>Uno o più giocatori in un solo PNG trasparente</small>
            <input type="file" accept="image/png,.png" onChange={event => { uploadWeekPosterSubject(event.target.files?.[0]); event.target.value = ''; }} />
          </label>
          {state.weekPoster.subject && <button className="gg-remove-image" type="button" onClick={() => { posterUploadVersion.current++; updateWeekPoster({ subject: '' }); }}>Rimuovi PNG</button>}
          <div className="gg-grid gg-sliders">
            <RangeField label="Giocatori · posizione orizzontale" value={state.weekPoster.x} min={-360} max={360} suffix=" px" onChange={x => updateWeekPoster({ x })} />
            <RangeField label="Giocatori · posizione verticale" value={state.weekPoster.y} min={-300} max={260} suffix=" px" onChange={y => updateWeekPoster({ y })} />
            <RangeField label="Giocatori · zoom" value={state.weekPoster.zoom} min={0.65} max={2} step={0.05} onChange={zoom => updateWeekPoster({ zoom })} />
            <Select label="Logo sponsor" value={state.weekPoster.sponsorId} onChange={sponsorId => updateWeekPoster({ sponsorId })} options={[{ value: '', label: 'Nessuno' }, ...sponsorOptions]} />
            <RangeField label="Font Questa settimana" value={state.weekPoster.titleSize} min={68} max={140} suffix=" px" onChange={titleSize => updateWeekPoster({ titleSize })} />
            <RangeField label="Font Powered by" value={state.weekPoster.sponsorLabelSize} min={12} max={36} suffix=" px" onChange={sponsorLabelSize => updateWeekPoster({ sponsorLabelSize })} />
          </div>
        </section> : <section className="gg-panel"><div className="gg-panel-head"><span>03</span><h3>Soggetto in primo piano</h3></div><p className="gg-help">Carica un PNG del soggetto già scontornato per disporre i GLASS davanti o dietro di lui.</p><div className="gg-actions"><label className="gg-csv-upload">Carica PNG trasparente<input type="file" accept="image/png" onChange={event => { uploadSubject(event.target.files?.[0]); event.target.value = ''; }} /></label>{state.subjectPhoto && <button type="button" onClick={() => update('subjectPhoto', '')}>Rimuovi soggetto</button>}</div><p className="gg-local-note">Il PNG deve avere la stessa dimensione della foto originale, così i due livelli restano allineati.</p></section>)}

        {state.type === 'week' && <section className="gg-panel">
          <div className="gg-panel-head"><span>{isWeekPoster ? '03' : '04'}</span><h3>{isWeekPoster ? 'Schede partita' : 'Partite e glass'}</h3></div>
          <p className="gg-help">{isWeekPoster ? 'Le schede si dispongono in basso nell’ordine mostrato qui.' : 'Ogni glass partita contiene un incontro diverso. Il glass “Titolo e sponsor” contiene l’intestazione, POWERED BY e il logo scelto. Trascina i glass sull’anteprima anche con il dito.'}</p>
          {state.glasses.filter(glass => !isWeekPoster || glass.kind === 'match').map((glass, index) => <div className="gg-appointment" key={glass.id}>
            <div className="gg-row-title"><strong>{isWeekPoster ? 'Partita' : 'Glass'} {index + 1} · {glass.kind === 'sponsor' ? 'Titolo e sponsor' : `${glass.match.homeTeam || 'Casa'} – ${glass.match.awayTeam || 'Ospite'}`}</strong><button type="button" aria-label={`Elimina ${isWeekPoster ? 'partita' : 'glass'} ${index + 1}`} onClick={() => setState(current => ({ ...current, glasses: current.glasses.filter(item => item.id !== glass.id) }))}><Trash2 size={17} /></button></div>
            <div className="gg-grid">
              {!isWeekPoster && <Select label="Livello del glass" value={glass.layer} onChange={value => updateGlass(glass.id, { layer: value as Glass['layer'] })} options={[{ value: 'behind', label: 'Dietro il soggetto' }, { value: 'front', label: 'Davanti al soggetto' }]} />}
              {glass.kind === 'sponsor' ? <Select label="Logo sponsor" value={glass.sponsorId} onChange={value => changeGlassSponsor(glass.id, value)} options={sponsorOptions} /> : <>
              <Select label="Partita dal calendario" value={glass.match.gameId} onChange={value => pickWeekGame(glass.id, value)} options={[{ value: '', label: 'Compila manualmente' }, ...games.filter(game => !state.glasses.some(item => item.id !== glass.id && item.kind === 'match' && item.match.gameId === game.id)).map(game => ({ value: game.id, label: `${game.date} · ${game.home} – ${game.away}` }))]} />
              <Select label="Campionato" value={glass.match.title} onChange={value => updateGlassMatch(glass.id, { title: value })} options={[{ value: 'UISP Gold', label: 'UISP Gold' }, { value: 'UISP Platinum', label: 'UISP Platinum' }]} />
              <Field label="Squadra di casa" value={glass.match.homeTeam} onChange={value => updateGlassMatch(glass.id, { homeTeam: value })} />
              <Field label="Squadra ospite" value={glass.match.awayTeam} onChange={value => updateGlassMatch(glass.id, { awayTeam: value })} />
              <Select label="Logo casa" value={glass.match.homeLogo} onChange={value => updateGlassMatch(glass.id, { homeLogo: value })} options={[{ value: '', label: 'Nessuno' }, ...logoOptions]} />
              <Select label="Logo ospite" value={glass.match.awayLogo} onChange={value => updateGlassMatch(glass.id, { awayLogo: value })} options={[{ value: '', label: 'Nessuno' }, ...logoOptions]} />
              <Field label="Giornata" value={glass.match.round} placeholder="Es. 3" onChange={value => updateGlassMatch(glass.id, { round: value })} />
              <Field label="Data e ora" value={glass.match.dateTime} onChange={value => updateGlassMatch(glass.id, { dateTime: value })} />
              <Field label="Luogo" value={glass.match.address} onChange={value => updateGlassMatch(glass.id, { address: value })} />
              {!isWeekPoster && <RangeField label="Distanza loghi–prima riga" value={glass.detailsGap} min={0} max={100} suffix=" px" onChange={value => updateGlass(glass.id, { detailsGap: value })} />}
              </>}
            </div>
            <div className="gg-grid gg-sliders" role="group" aria-label={`Dimensioni font ${isWeekPoster ? 'partita' : 'glass'} ${index + 1}`}>
              {glass.kind === 'sponsor' ? <>
                <RangeField label="Font Questa settimana" value={state.weekHeaderFontSizes.title} min={12} max={100} suffix=" px" onChange={value => update('weekHeaderFontSizes', { ...state.weekHeaderFontSizes, title: value })} />
                <RangeField label="Font Powered by" value={state.weekHeaderFontSizes.poweredBy} min={12} max={48} suffix=" px" onChange={value => update('weekHeaderFontSizes', { ...state.weekHeaderFontSizes, poweredBy: value })} />
              </> : WEEK_MATCH_FONT_CONTROLS.map(([key, label, max]) => (
                <RangeField key={key} label={isWeekPoster && key === 'round' ? 'Font squadre' : label} value={glass.fontSizes[key]} min={12} max={max} suffix=" px" onChange={value => updateGlassFont(glass.id, key, value)} />
              ))}
            </div>
            {!isWeekPoster && <div className="gg-grid gg-sliders">{(['x', 'y', 'width', 'height'] as const).map(key => <RangeField key={key} label={key === 'x' ? 'X' : key === 'y' ? 'Y' : key === 'width' ? 'Larghezza' : 'Altezza'} value={glass[key]} min={key === 'width' ? (glass.kind === 'sponsor' ? 600 : 280) : key === 'height' ? (glass.kind === 'sponsor' ? 130 : 380) : 0} max={key === 'x' ? 1080 - glass.width : key === 'y' ? canvasHeight - glass.height : key === 'width' ? (glass.kind === 'sponsor' ? 964 : 660) : (glass.kind === 'sponsor' ? 280 : 680)} suffix=" px" onChange={value => updateGlass(glass.id, { [key]: value })} />)}</div>}
          </div>)}
          <button className="gg-add" type="button" onClick={addGlass}><Plus size={17} /> {isWeekPoster ? 'Aggiungi partita' : 'Aggiungi glass'}</button>
        </section>}

        {state.type !== 'week' && state.type !== 'partita-completa' && <section className="gg-panel"><div className="gg-panel-head"><span>04</span><h3>Sponsor</h3></div><Select label="Logo sponsor" value={state.sponsor} onChange={value => update('sponsor', value)} options={sponsorOptions} /></section>}
        </Fragment>
        <p className="gg-local-note">Il lavoro resta in questa scheda: scarica il PNG prima di chiuderla.</p>
      </div>
      <aside className="gg-preview"><div className="gg-preview-head"><div><p className="gg-eyebrow">ANTEPRIMA LIVE</p><h2>{isWeekPoster ? 'Week Poster' : TYPE_LABELS[state.type]}</h2></div><span>{canvasWidth} × {canvasHeight} px</span></div><div className="gg-canvas-wrap"><canvas key={state.type} ref={canvasRef} width={canvasWidth} height={canvasHeight} aria-label={`Anteprima ${isWeekPoster ? 'Week Poster' : TYPE_LABELS[state.type]}`} onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} style={{ aspectRatio: `${canvasWidth} / ${canvasHeight}`, touchAction: state.type === 'week' && !isWeekPoster ? 'none' : 'auto' }} /></div>{message && <p className="gg-message" role="status">{message}</p>}<button className="gg-download" type="button" disabled={!ready} onClick={downloadPng}><ArrowDownToLine size={19} /> Scarica PNG</button><p className="gg-preview-note">{state.type === 'partita-completa' ? 'Orizzontale 16:9' : state.type === 'week' && state.weekFormat === 'story' ? 'Storia Instagram' : 'Post Instagram'} · esportazione alla risoluzione originale.</p></aside>
    </div>
  </main>;
}
