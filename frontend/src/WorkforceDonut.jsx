import { useMemo, useState } from 'react';

const COLORS = {
  total: '#3B82F6',
  active: '#22C55E',
  leave: '#E52437',
};

/**
 * Workforce Overview doughnut.
 * Outer ring (blue)  = Total Workforce (Active + On Leave, exited excluded) = 100%.
 * Inner ring (green / red) = Active vs On Leave share of that total.
 */
export function WorkforceDonut({ employees }) {
  const [hover, setHover] = useState(null);

  const stats = useMemo(() => {
    const active = employees.filter((e) => e.employment_status === 'ACTIVE').length;
    const leave = employees.filter((e) => e.employment_status === 'ON_LEAVE').length;
    const total = active + leave;
    const pct = (n) => (total === 0 ? 0 : Math.round((n / total) * 100));
    return { total, active, leave, activePct: pct(active), leavePct: pct(leave) };
  }, [employees]);

  const { total, active, leave } = stats;
  const gap = total ? Math.min(1.5, (Math.min(active, leave) / total) * 50) : 0;
  const activeLen = total === 0 ? 0 : Math.max(0, (active / total) * 100 - gap);
  const leaveLen = total === 0 ? 0 : Math.max(0, (leave / total) * 100 - gap);

  const items = [
    { key: 'total', label: 'Total Workforce', value: total, pct: total ? 100 : 0, color: COLORS.total },
    { key: 'active', label: 'Active Workforce', value: active, pct: stats.activePct, color: COLORS.active },
    { key: 'leave', label: 'On Leave', value: leave, pct: stats.leavePct, color: COLORS.leave },
  ];

  const center = hover ? items.find((i) => i.key === hover) : items[0];
  const dim = (k) => (hover && hover !== k ? 0.3 : 1);

  return (
    <section className="crystal-card rounded-3xl p-5 sm:p-6">
      <div className="mb-4">
        <h3 className="text-lg font-bold text-main">Workforce Overview</h3>
        <p className="text-xs text-sub">Active employees and those on leave, excluding recorded exits.</p>
      </div>

      <div className="flex flex-col sm:flex-row md:flex-col lg:flex-row items-center gap-6 lg:gap-10">
        <div className="relative w-52 h-52 shrink-0">
          <svg
            viewBox="0 0 200 200"
            className="w-full h-full -rotate-90"
            role="img"
            aria-label={`Total workforce ${total}, active ${active}, on leave ${leave}`}
          >
            {/* Outer ring — Total (blue) */}
            <circle cx="100" cy="100" r="88" fill="none" stroke="var(--border-subtle)" strokeWidth="8" />
            <circle
              cx="100" cy="100" r="88" fill="none" stroke={COLORS.total} strokeWidth="8"
              pathLength="100" strokeDasharray={`${total ? 100 : 0} 100`}
              style={{ opacity: dim('total'), transition: 'opacity .2s, stroke-dasharray .6s ease' }}
              onMouseEnter={() => setHover('total')} onMouseLeave={() => setHover(null)}
            />
            {/* Inner ring track */}
            <circle cx="100" cy="100" r="66" fill="none" stroke="var(--border-subtle)" strokeWidth="20" />
            {/* Active (green) */}
            <circle
              cx="100" cy="100" r="66" fill="none" stroke={COLORS.active} strokeWidth="20"
              pathLength="100" strokeDasharray={`${activeLen} 100`} strokeDashoffset={-gap / 2}
              style={{ opacity: dim('active'), transition: 'opacity .2s, stroke-dasharray .6s ease' }}
              onMouseEnter={() => setHover('active')} onMouseLeave={() => setHover(null)}
            />
            {/* On Leave (red) */}
            <circle
              cx="100" cy="100" r="66" fill="none" stroke={COLORS.leave} strokeWidth="20"
              pathLength="100" strokeDasharray={`${leaveLen} 100`}
              strokeDashoffset={-(activeLen + gap * 1.5)}
              style={{ opacity: dim('leave'), transition: 'opacity .2s, stroke-dasharray .6s ease' }}
              onMouseEnter={() => setHover('leave')} onMouseLeave={() => setHover(null)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
            <span className="text-4xl font-extrabold text-main tabular-nums">{center.value}</span>
            <span className="text-[10px] font-bold uppercase tracking-wide mt-0.5" style={{ color: "var(--text-secondary)" }}>
              {center.label}
            </span>
          </div>
        </div>

        <ul className="w-full grid gap-3">
          {items.map((it) => (
            <li
              key={it.key}
              onMouseEnter={() => setHover(it.key)}
              onMouseLeave={() => setHover(null)}
              className="flex items-center justify-between rounded-2xl px-4 py-3 crystal-row-hover transition"
              style={{ border: '1px solid var(--border-subtle)', opacity: dim(it.key) }}
            >
              <div className="flex items-center gap-3">
                <span className="w-3 h-3 rounded-full" style={{ background: it.color }} />
                <span className="text-xs font-bold uppercase tracking-wide text-main">{it.label}</span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-main tabular-nums">{it.value}</span>
                <span className="text-xs font-semibold text-sub tabular-nums w-10 text-right">{it.pct}%</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
