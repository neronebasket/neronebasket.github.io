'use client';

import { useEffect, useState } from 'react';
import { romeDate } from './rome-date';

export function useRomeDate(initialDate: string) {
  const [date, setDate] = useState(initialDate);
  useEffect(() => {
    const refresh = () => setDate(romeDate());
    refresh();
    const timer = window.setInterval(refresh, 1000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return date;
}

export function upcomingGames<T extends { status: string; date: string; time: string }>(games: T[], today: string) {
  return games.filter((game) => game.status === 'scheduled' && game.date >= today)
    .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
}
