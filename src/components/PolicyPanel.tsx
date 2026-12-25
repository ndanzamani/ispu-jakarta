import { ClipboardCheck, Info } from 'lucide-react';
import type { PolicySection } from '../data/policies';

interface PolicyPanelProps {
  title: string;
  badgeLabel: string;
  badgeColor: string;
  summary: string;
  sections: PolicySection[];
  stationFocus?: {
    stationName: string;
    focus: string;
    metricNote: string;
  } | null;
}

export function PolicyPanel({
  title,
  badgeLabel,
  badgeColor,
  summary,
  sections,
  stationFocus,
}: PolicyPanelProps) {
  return (
    <section className="celestial-card p-5 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 shrink-0">
            <ClipboardCheck className="w-4 h-4 text-[#392ccd] shrink-0" />
            <h3 className="text-[15px] font-semibold text-[#001737] whitespace-nowrap">
              Rekomendasi Kebijakan DLH
            </h3>
          </div>
          <span
            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-[3px] border max-w-full ${
              badgeColor === '#F59E0B'
                ? 'text-[#92400E] dark:text-amber-300'
                : badgeColor === '#10B981'
                  ? 'text-[#0d8240] dark:text-emerald-300'
                  : 'text-[#b80b46] dark:text-rose-300'
            }`}
            style={{
              backgroundColor: `${badgeColor}1a`,
              borderColor: `${badgeColor}45`,
            }}
          >
            {badgeLabel}
          </span>
        </div>

        <p className="text-xs font-bold text-[#392ccd] mt-2.5">{title}</p>
        <p className="text-xs text-[#76838f] mt-1 leading-relaxed">{summary}</p>

        {stationFocus && (
          <div className="mt-3 p-3 rounded-[4px] bg-[#e8eff9]/70 border border-[#2b80ff]/25">
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#001737]">
              <Info className="w-3.5 h-3.5 text-[#2b80ff] shrink-0" />
              <span>Fokus Stasiun Terpilih: {stationFocus.stationName}</span>
            </div>
            <p className="text-[11px] text-[#001737]/80 mt-1 leading-snug">
              <strong className="font-semibold">{stationFocus.focus}:</strong> {stationFocus.metricNote}
            </p>
          </div>
        )}

        <div className="mt-3.5 space-y-2.5">
          {sections.map((sec) => (
            <div key={sec.heading} className="p-3 rounded-[4px] bg-[#f8fafd] border border-[#e7eaed]">
              <div className="text-xs font-semibold text-[#001737]">{sec.heading}</div>
              <p className="text-[11px] text-[#76838f] mt-1 leading-relaxed">{sec.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
