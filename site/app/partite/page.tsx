import type { Metadata } from 'next';
import { CompetitionChoice } from '@/components/competition-choice';

export const dynamic = 'force-static';
export const metadata: Metadata = { title: 'Partite' };

export default function GamesPage() {
  return <CompetitionChoice title="Partite" section="partite" />;
}
