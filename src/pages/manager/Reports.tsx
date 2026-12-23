import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CalendarDays, ChartColumn, ChevronLeft, ChevronRight, Clock, Download, FileText, Percent, CalendarX2 } from 'lucide-react';
import type { Activity } from '../../lib/types';
import { laporanBulanan, laporanHarian, hoursFor, closureAt, peakHours, useDB, userById, isActive } from '../../lib/store';
import { addDays, addMonths, daysInMonth, fmtDate, fmtMonth, fromKey, hh, monthKey, todayKey } from '../../lib/date';
import { useI18n } from '../../lib/i18n';
import { ACTIVITIES } from '../../lib/config';
import { Page } from '../../components/Shell';
import { Avatar, Empty, Seg, StatusBadge, roleLabel, useToast } from '../../components/ui';
import { ActivityIcon } from '../../components/icons';
import { Kpi } from '../admin/Dashboard';

type View = 'daily' | 'monthly';
const pct = (x: number) => `${Math.round(x * 100)}%`;

function Bars({ data, highlight, label }: { data: { key: string; label: string; value: number; muted?: boolean; title: string }[]; highlight?: string; label: string }) {
  const max = Math.max(4, ...data.map((d) => d.value));
  const top = Math.ceil((max + 1) / 4) * 4;
  // long months: label day 1 and every 5th day, plus the highlighted day, never two side by side
  const hl = data.findIndex((d) => d.key === highlight);
  const showLabel = (i: number) => {
    if (data.length <= 16 || i === hl) return true;
    const regular = i === 0 || (i + 1) % 5 === 0;
    return regular && (hl < 0 || Math.abs(i - hl) > 1);
  };
  return (
    <figure className="chart" aria-label={label}>
      <div className="chart-plot">
        <div className="chart-grid" aria-hidden="true">
          {[1, 0.75, 0.5, 0.25, 0].map((g) => (
            <span key={g}>
              <em className="tabular">{Math.round(top * g)}</em>
            </span>
          ))}
        </div>
        <ul className="chart-bars" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}>
          {data.map((d) => (
            <li key={d.key} title={d.title} className={`${d.key === highlight ? 'is-hl' : ''}${d.muted ? ' is-muted' : ''}`}>
              <span className="bar-col" style={{ height: `${(d.value / top) * 100}%` }}>
                {d.value > 0 && data.length <= 16 && <b className="tabular">{d.value}</b>}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="chart-x" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }} aria-hidden="true">
        {data.map((d, i) => (
          <li key={d.key} className={`tabular${d.key === highlight ? ' is-hl' : ''}`}>
            {showLabel(i) ? d.label : ''}
          </li>
        ))}
      </ul>
      <table className="sr-only">
        <tbody>
          {data.map((d) => (
            <tr key={d.key}>
              <th>{d.title}</th>
              <td>{d.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

export default function Reports() {
  const { t, lang } = useI18n();
  const toast = useToast();
  const db = useDB((d) => d);
  const [params] = useSearchParams();
  const today = todayKey();
  const [view, setView] = useState<View>(params.get('view') === 'monthly' ? 'monthly' : params.get('view') === 'daily' ? 'daily' : 'monthly');
  const [month, setMonth] = useState(monthKey(today));
  const [day, setDay] = useState(today);
  const [act, setAct] = useState<Activity | 'all'>('all');

  /* ---------- monthly (laporanBulanan) ---------- */
  const mDays = useMemo(() => daysInMonth(month).filter((d) => d <= addDays(today, db.rules.windowDays)), [month, today, db.rules.windowDays]);
  const pastDays = mDays.filter((d) => d <= today);
  const mStats = laporanBulanan(db, mDays, act);
  // compare with the same days of the previous month, so a month in progress is a fair match
  const prevMonthDays = daysInMonth(addMonths(month, -1));
  const prevDays = month === monthKey(today) ? prevMonthDays.slice(0, pastDays.length) : prevMonthDays;
  const prevStats = laporanBulanan(db, prevDays, act);
  const sum = (arr: typeof mStats, k: 'bookings' | 'hours' | 'cancelled' | 'open') => arr.reduce((s, x) => s + x[k], 0);
  const pStats = mStats.filter((s) => pastDays.includes(s.date));
  const total = sum(pStats, 'bookings');
  const prevTotal = sum(prevStats, 'bookings');
  const hours = sum(pStats, 'hours');
  const prevHours = sum(prevStats, 'hours');
  const util = sum(pStats, 'open') ? hours / sum(pStats, 'open') : 0;
  const prevUtil = sum(prevStats, 'open') ? prevHours / sum(prevStats, 'open') : 0;
  const cancelled = sum(pStats, 'cancelled');
  const cRate = total + cancelled ? cancelled / (total + cancelled) : 0;
  const prevCRate = sum(prevStats, 'bookings') + sum(prevStats, 'cancelled') ? sum(prevStats, 'cancelled') / (sum(prevStats, 'bookings') + sum(prevStats, 'cancelled')) : 0;
  const byAct = ACTIVITIES.map((a) => ({ a, n: mStats.reduce((s, x) => s + x.byActivity[a], 0) }));
  const actTotal = byAct.reduce((s, x) => s + x.n, 0) || 1;
  const peaks = peakHours(db, pastDays);
  const closedDays = mDays.filter((d) => hoursFor(db, d).closed);
  const prevName = prevDays.length
    ? `${fromKey(prevDays[0]).getDate()}–${fmtDate(prevDays[prevDays.length - 1], lang, 'day')}`
    : fmtMonth(addMonths(month, -1), lang);

  /* ---------- daily (laporanHarian) ---------- */
  const { stats: dStat, bookings: dList } = laporanHarian(db, day, act);
  const dh = hoursFor(db, day);
  const hourRows = Array.from({ length: 14 }, (_, i) => 7 + i).map((h) => {
    const booked = db.bookings.some((b) => b.date === day && isActive(b) && (act === 'all' || b.activity === act) && h >= b.start && h < b.end);
    const closed = dh.closed || h < dh.open || h >= dh.close || !!closureAt(db, day, h);
    return { h, booked, closed };
  });

  const delta = (cur: number, prev: number, fmt: (n: number) => string, lowerIsBetter = false) => {
    const d = cur - prev;
    const dir: 'up' | 'down' | undefined = d === 0 ? undefined : (d > 0) !== lowerIsBetter ? 'up' : 'down';
    return { text: t('rep.vs', { d: `${d >= 0 ? '+' : '−'}${fmt(Math.abs(d))}`, m: prevName }), dir };
  };

  const exportIt = async (kind: 'pdf' | 'csv') => {
    const ex = await import('../../lib/export');
    const actName = act === 'all' ? t('common.allActivities') : t(`act.${act}`);
    if (view === 'monthly') {
      const head = [t('col.date'), t('rep.bookings'), t('rep.hours'), t('rep.util'), t('rep.cancelled')];
      const rows = pStats.slice().reverse().map((s) => [fmtDate(s.date, lang), s.bookings, s.hours, s.open ? pct(s.utilization) : t('fac.closed'), s.cancelled]);
      const title = t('rep.monthlyTitle', { m: fmtMonth(month, lang) });
      await ex.eksporLaporan(kind, title, `${db.facility.name} · ${actName}`, head, rows, `BeeSport-report-${month}.pdf`, [
          [t('rep.total'), String(total)],
          [t('rep.hoursBooked'), `${hours} h`],
          [t('rep.utilization'), pct(util)],
          [t('rep.cancelRate'), pct(cRate)],
        ]);
    } else {
      const head = [t('col.time'), t('col.bookingId'), t('col.member'), t('col.activity'), t('col.people'), t('col.status')];
      const rows = dList.map((b) => [`${hh(b.start)}-${hh(b.end)}`, b.id, userById(db, b.userId)?.name ?? '', t(`act.${b.activity}`), b.participants, t(`status.${b.status}`)]);
      const title = t('rep.dailyTitle', { d: fmtDate(day, lang) });
      await ex.eksporLaporan(kind, title, `${db.facility.name} · ${actName}`, head, rows, `BeeSport-report-${day}.pdf`, [
          [t('rep.bookings'), String(dStat.bookings)],
          [t('rep.hoursBooked'), `${dStat.hours} h`],
          [t('rep.utilization'), pct(dStat.utilization)],
          [t('rep.cancelled'), String(dStat.cancelled)],
        ]);
    }
    toast(t('common.exported'));
  };

  return (
    <Page title={t('nav.reports')} crumbs={[{ label: t('nav.home') }, { label: t('nav.reports') }]}>
      <div className="toolbar">
        <div className="toolbar-filters" style={{ marginLeft: 0 }}>
          <Seg<View> label={t('nav.reports')} value={view} onChange={setView} options={[{ value: 'daily', label: t('rep.daily') }, { value: 'monthly', label: t('rep.monthly') }]} />
          {view === 'monthly' ? (
            <div className="inline">
              <button type="button" className="icon-btn" onClick={() => setMonth(addMonths(month, -1))} aria-label={t('rep.prevMonth')}>
                <ChevronLeft />
              </button>
              <span className="week-label" style={{ minWidth: 150, justifyContent: 'center' }}>
                <CalendarDays aria-hidden="true" />
                {fmtMonth(month, lang)}
              </span>
              <button type="button" className="icon-btn" onClick={() => setMonth(addMonths(month, 1))} disabled={month >= monthKey(today)} aria-label={t('rep.nextMonth')}>
                <ChevronRight />
              </button>
            </div>
          ) : (
            <input className="input select-sm date-input" type="date" value={day} max={addDays(today, db.rules.windowDays)} onChange={(e) => e.target.value && setDay(e.target.value)} aria-label={t('col.date')} />
          )}
          <select className="select select-sm" value={act} onChange={(e) => setAct(e.target.value as Activity | 'all')} aria-label={t('col.activity')}>
            <option value="all">{t('common.allActivities')}</option>
            {ACTIVITIES.map((a) => (
              <option key={a} value={a}>{t(`act.${a}`)}</option>
            ))}
          </select>
        </div>
        <div className="inline">
          <button type="button" className="btn btn-outline" onClick={() => exportIt('pdf')}>
            <FileText aria-hidden="true" />
            {t('rep.exportPdf')}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => exportIt('csv')}>
            <Download aria-hidden="true" />
            {t('rep.exportExcel')}
          </button>
        </div>
      </div>

      {view === 'monthly' ? (
        <>
          <div className="kpis">
            <Kpi label={t('rep.total')} value={total} icon={<CalendarDays />} delta={delta(total, prevTotal, (n) => String(n))} />
            <Kpi label={t('rep.hoursBooked')} value={`${hours} h`} icon={<Clock />} delta={delta(hours, prevHours, (n) => `${n} h`)} />
            <Kpi label={t('rep.utilization')} value={pct(util)} icon={<Percent />} tone="success" delta={delta(Math.round(util * 100), Math.round(prevUtil * 100), (n) => `${n} pt`)} />
            <Kpi label={t('rep.cancelRate')} value={pct(cRate)} icon={<CalendarX2 />} tone="danger" delta={delta(Math.round(cRate * 1000) / 10, Math.round(prevCRate * 1000) / 10, (n) => `${n.toFixed(1)} pt`, true)} />
          </div>

          <div className="grid-side" style={{ marginTop: 24 }}>
            <section className="card card-pad">
              <div className="card-head" style={{ alignItems: 'flex-start' }}>
                <div>
                  <h2 className="card-title">{t('rep.perDay')}</h2>
                  <p className="card-sub">{db.facility.name} · {fmtMonth(month, lang)}</p>
                </div>
                <ul className="legend" style={{ marginTop: 0 }}>
                  <li><span className="legend-dot legend-selected" aria-hidden="true" />{t('rep.bookings')}</li>
                  {month === monthKey(today) && <li><span className="legend-dot legend-today" aria-hidden="true" />{t('rep.today')}</li>}
                </ul>
              </div>
              <Bars
                label={t('rep.perDay')}
                highlight={today}
                data={mStats.map((s) => ({ key: s.date, label: String(fromKey(s.date).getDate()), value: s.bookings, muted: s.date > today, title: `${fmtDate(s.date, lang)}: ${s.bookings}` }))}
              />
              {closedDays.length > 0 && <p className="hint" style={{ marginTop: 8 }}>{t('rep.closedDays', { d: closedDays.map((d) => fromKey(d).getDate()).join(', ') })}</p>}
            </section>

            <section className="card card-pad">
              <h2 className="card-title" style={{ marginBottom: 16 }}>{t('rep.byActivity')}</h2>
              <ul className="act-bars">
                {byAct.map(({ a, n }) => (
                  <li key={a}>
                    <div className="spread">
                      <span className="cell-act"><ActivityIcon activity={a} />{t(`act.${a}`)}</span>
                      <span className="tabular muted">{n} · {pct(n / actTotal)}</span>
                    </div>
                    <div className="bar"><span className={`fill-${a}`} style={{ width: pct(n / actTotal) }} /></div>
                  </li>
                ))}
              </ul>
              <hr className="divider" />
              <p className="label">{t('rep.peak')}</p>
              {peaks.length ? (
                <>
                  <p className="peak tabular">{hh(peaks[0].hour)} – {hh(peaks[0].hour + 1)} <span className="muted">({pct(peaks[0].rate)} {t('rep.full')})</span></p>
                  <p className="hint tabular">{t('rep.quietest', { h: `${hh(peaks[peaks.length - 1].hour)} – ${hh(peaks[peaks.length - 1].hour + 1)}`, p: pct(peaks[peaks.length - 1].rate) })}</p>
                </>
              ) : (
                <p className="hint">—</p>
              )}
            </section>
          </div>

          <section style={{ marginTop: 24 }}>
            <h2 className="card-title" style={{ marginBottom: 12 }}>{t('rep.dailyBreakdown')}</h2>
            {pStats.length === 0 ? (
              <div className="card"><Empty icon={<ChartColumn />} title={t('rep.noData')} /></div>
            ) : (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>{t('col.date')}</th>
                      <th>{t('rep.bookings')}</th>
                      <th>{t('rep.hours')}</th>
                      <th style={{ width: '32%' }}>{t('rep.util')}</th>
                      <th>{t('rep.cancelled')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pStats.slice().reverse().map((s) => (
                      <tr key={s.date}>
                        <td className="strong">
                          <button type="button" className="link-btn" onClick={() => { setDay(s.date); setView('daily'); }}>{fmtDate(s.date, lang)}</button>
                        </td>
                        <td className="tabular">{s.bookings}</td>
                        <td className="tabular">{s.hours} h</td>
                        <td>
                          {s.open ? (
                            <div className="util-cell">
                              <div className="bar"><span style={{ width: pct(s.utilization) }} /></div>
                              <span className="tabular">{pct(s.utilization)}</span>
                            </div>
                          ) : (
                            <span className="cell-muted">{t('fac.closed')}</span>
                          )}
                        </td>
                        <td className="tabular">{s.cancelled}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          <div className="kpis">
            <Kpi label={t('rep.bookings')} value={dStat.bookings} icon={<CalendarDays />} delta={{ text: fmtDate(day, lang) }} />
            <Kpi label={t('rep.hoursBooked')} value={`${dStat.hours} h`} icon={<Clock />} delta={{ text: t('rep.ofOpen', { n: dStat.open }) }} />
            <Kpi label={t('rep.utilization')} value={dStat.open ? pct(dStat.utilization) : '—'} icon={<Percent />} tone="success" delta={{ text: dh.closed ? t('fac.closed') : `${hh(dh.open)} – ${hh(dh.close)}` }} />
            <Kpi label={t('rep.cancelled')} value={dStat.cancelled} icon={<CalendarX2 />} tone="danger" delta={{ text: t('admin.ofBookings', { n: dStat.bookings + dStat.cancelled }) }} />
          </div>

          <div className="grid-side" style={{ marginTop: 24 }}>
            <section>
              <h2 className="card-title" style={{ marginBottom: 12 }}>{t('rep.dayBookings')}</h2>
              {dList.length === 0 ? (
                <div className="card"><Empty icon={<CalendarDays />} title={dh.closed ? t('admin.closedToday') : t('rep.noBookingsDay')} /></div>
              ) : (
                <div className="table-wrap">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>{t('col.time')}</th>
                        <th>{t('col.member')}</th>
                        <th>{t('col.activity')}</th>
                        <th>{t('col.people')}</th>
                        <th>{t('col.status')}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {dList.map((b) => {
                        const u = userById(db, b.userId);
                        return (
                          <tr key={b.id}>
                            <td className="strong tabular">{hh(b.start)}–{hh(b.end)}</td>
                            <td>
                              {u && (
                                <div className="person">
                                  <Avatar user={u} size="sm" me={u.id === 'u-dhesaja'} />
                                  <div style={{ minWidth: 0 }}>
                                    <div className="person-name">{u.name}</div>
                                    <div className="person-sub">{roleLabel(u, t)}</div>
                                  </div>
                                </div>
                              )}
                            </td>
                            <td><span className="cell-act"><ActivityIcon activity={b.activity} />{t(`act.${b.activity}`)}</span></td>
                            <td className="tabular">{b.participants}</td>
                            <td><StatusBadge status={b.status} /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
            <section className="card card-pad">
              <h2 className="card-title" style={{ marginBottom: 4 }}>{t('rep.hourly')}</h2>
              <p className="card-sub" style={{ marginBottom: 16 }}>{fmtDate(day, lang, 'long')}</p>
              <ul className="hour-map">
                {hourRows.map((r) => (
                  <li key={r.h} className={r.closed ? 'is-closed' : r.booked ? 'is-booked' : ''}>
                    <span className="tabular">{hh(r.h)}</span>
                    <span className="hour-bar" />
                    <span className="hint">{r.closed ? t('slot.closed') : r.booked ? t('slot.booked') : t('slot.available')}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      )}
    </Page>
  );
}
