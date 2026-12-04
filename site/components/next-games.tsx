'use client';

import Link from '@/components/site-link';
import { CalendarDays, MapPin } from 'lucide-react';
import { Countdown } from '@/components/countdown';
import { assetPath, sitePath } from '@/lib/paths';
import { sportsData } from '@/lib/generated-data';
import { clubTeams, isClubTeam } from '@/lib/site-data';
import { useRomeDate, upcomingGames } from '@/lib/game-calendar';

export function NextGames({ initialDate, currentSeasonLabel }: { initialDate: string; currentSeasonLabel: string }) {
  const today = useRomeDate(initialDate);
  const upcoming = upcomingGames(sportsData.competitions.flatMap((competition) => competition.games.map((game) => ({
    ...game,
    competitionName: game.phase === 'friendly' ? 'Amichevole' : competition.name,
  }))), today).filter((game) => isClubTeam(game.home_team) || isClubTeam(game.away_team));
  const nextGames = clubTeams.map((clubTeam) => ({
    clubTeam,
    game: upcoming.find((game) => game.home_team === clubTeam.id || game.away_team === clubTeam.id),
  }));
  return (
    <div className="next-games" aria-label="Prossime partite delle squadre Nerone">
      {nextGames.map(({ clubTeam, game }) => {
        const homeName = game ? sportsData.teams[game.home_team]?.short_name ?? game.home_team : '';
        const awayName = game ? sportsData.teams[game.away_team]?.short_name ?? game.away_team : '';
        const clubLogo = sportsData.teams[clubTeam.id]?.logo_on_dark;
        const content = <>
          <div className="next-game-heading">
            <img src={assetPath(clubLogo || '/assets/logo-bianco.png')} alt="" />
            <p><span>Prossima partita</span><strong>{clubTeam.shortName}</strong></p>
          </div>
          <div className="next-game-state">
            <strong>{game ? `${homeName} – ${awayName}` : 'Calendario in aggiornamento'}</strong>
            <span>{game?.competitionName ?? `Stagione ${currentSeasonLabel}`}</span>
          </div>
          <div className="next-game-meta">
            <span><CalendarDays size={15} /> {game ? `${game.date} · ${game.time || 'Da definire'}` : 'Date in arrivo'}</span>
            <span><MapPin size={15} /> {game?.venue || 'Anzio'}</span>
          </div>
          {game?.time && <Countdown key={game.id} target={`${game.date}T${game.time}:00`} />}
        </>;

        return game && game.phase !== 'friendly'
          ? <Link className="next-game" href={sitePath(`/partite/${game.id}`)} aria-label={`Apri la partita ${homeName} contro ${awayName}`} key={clubTeam.id}>{content}</Link>
          : <aside className="next-game" aria-label={`Prossima partita ${clubTeam.shortName}`} key={clubTeam.id}>{content}</aside>;
      })}
    </div>
  );
}
