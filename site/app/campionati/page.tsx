import type { Metadata } from 'next';
import { ArrowRight } from 'lucide-react';
import Link from '@/components/site-link';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { archivePath } from '@/lib/site-data';
import { sitePath } from '@/lib/paths';
import { sportsData } from '@/lib/generated-data';

export const dynamic = 'force-static';
export const metadata: Metadata = { title: 'Amatori UISP' };

export default function CompetitionsPage() {
  return <main>
    <SiteHeader light />
    <section className="competition-strip" aria-labelledby="league-choice">
      <div className="section-heading">
        <div>
          <p className="eyebrow dark">Stagione {sportsData.season.replace('-', '/')}</p>
          <h1 id="league-choice">Campionati</h1>
        </div>
      </div>
      <div className="competition-grid">
        {sportsData.competitions.map((competition) =>
          <Link className="competition-card" href={sitePath(archivePath('campionato', competition.id, sportsData.season))} key={competition.id}>
            <div>
              <p>{competition.team ? sportsData.teams[competition.team]?.name : ''}</p>
              <h3>{competition.name}</h3>
            </div>
            <ArrowRight size={24} aria-hidden="true" />
          </Link>
        )}
      </div>
    </section>
    <SiteFooter />
  </main>;
}
