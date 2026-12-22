import type { Metadata } from 'next';
import { CompetitionChoice } from '@/components/competition-choice';

export const dynamic = 'force-static';
export const metadata: Metadata = { title: 'Campionati' };

export default function CompetitionsPage() {
  return <CompetitionChoice title="Campionati" section="campionato" />;
}
