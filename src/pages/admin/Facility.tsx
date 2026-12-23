import { useEffect, useState, type FormEvent } from 'react';
import { Building2, CalendarX2, Info, Trash2, TriangleAlert } from 'lucide-react';
import type { DayHours, Rules } from '../../lib/types';
import { addClosure, removeClosure, kelolaJadwalOperasional, saveRules, kelolaFasilitas, useDB } from '../../lib/store';
import { fmtDate, hh, todayKey } from '../../lib/date';
import { useI18n } from '../../lib/i18n';
import { ACTIVITIES, DAY_FIRST_HOUR, DAY_LAST_HOUR } from '../../lib/config';
import { Page } from '../../components/Shell';
import { Badge, Empty, FieldError, Modal, useToast } from '../../components/ui';
import { ActivityIcon } from '../../components/icons';

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const HOURS = Array.from({ length: 24 - 6 + 1 }, (_, i) => 6 + i); // 06..24

export default function Facility() {
  const { t, lang } = useI18n();
  const toast = useToast();
  const db = useDB((d) => d);
  const today = todayKey();
  const [hoursDraft, setHoursDraft] = useState<DayHours[] | null>(null);
  const [rulesDraft, setRulesDraft] = useState<Rules | null>(null);
  const [toRemove, setToRemove] = useState<string | null>(null);
  const [c, setC] = useState({ date: '', start: '7', end: '8', reason: '' });
  const [cErr, setCErr] = useState<{ date?: string; time?: string; reason?: string }>({});

  useEffect(() => {
    if (window.location.hash === '#closure') document.getElementById('closure')?.scrollIntoView({ block: 'start' });
  }, []);

  const closures = [...db.closures].sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
  const upcoming = closures.filter((x) => x.date >= today);
  const past = closures.filter((x) => x.date < today).reverse().slice(0, 3);

  const submitClosure = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof cErr = {};
    if (!c.date) next.date = t('fac.errDate');
    else if (c.date < today) next.date = t('fac.errPastDate');
    if (Number(c.end) <= Number(c.start)) next.time = t('fac.errTime');
    if (c.reason.trim().length < 3) next.reason = t('fac.errReason');
    setCErr(next);
    if (Object.keys(next).length) return;
    const n = addClosure({ date: c.date, start: Number(c.start), end: Number(c.end), reason: c.reason });
    toast(n ? t('fac.closureSavedN', { n }) : t('fac.closureSaved'));
    setC({ date: '', start: '7', end: '8', reason: '' });
  };

  const hoursLabel = (d: DayHours) => (d.closed ? '—' : null);

  return (
    <Page title={t('nav.facility')} crumbs={[{ label: t('nav.home'), to: '/admin' }, { label: t('nav.facility') }]}>
      <div className="grid-side">
        <div className="stack" style={{ gap: 24 }}>
          <section className="card card-pad">
            <div className="spread fac-head" style={{ alignItems: 'flex-start' }}>
              <div className="person" style={{ alignItems: 'flex-start', gap: 16 }}>
                <span className="tile" style={{ width: 48, height: 48 }}>
                  <Building2 />
                </span>
                <div>
                  <h2 className="card-title" style={{ fontSize: 20 }}>{db.facility.name}</h2>
                  <p className="person-sub">
                    {db.facility.location} · {t('fac.capacity', { n: db.facility.capacity })}
                  </p>
                </div>
              </div>
              <div className="inline">
                {db.facility.isOpen ? <Badge tone="success">{t('fac.open')}</Badge> : <Badge tone="danger">{t('fac.closed')}</Badge>}
                <label className="switch">
                  <input
                    type="checkbox"
                    role="switch"
                    checked={db.facility.isOpen}
                    aria-label={t('admin.toggleOpen')}
                    onChange={(e) => {
                      kelolaFasilitas(e.target.checked);
                      toast(e.target.checked ? t('admin.nowOpen') : t('admin.nowClosed'));
                    }}
                  />
                </label>
              </div>
            </div>
            <div className="inline wrap" style={{ marginTop: 16 }}>
              <span className="hint">{t('fac.activities')}</span>
              {ACTIVITIES.map((a) => (
                <span key={a} className="chip chip-static">
                  <ActivityIcon activity={a} size={16} />
                  {t(`act.${a}`)} · {t(`unit.${a}`)}
                </span>
              ))}
            </div>
          </section>

          <section>
            <div className="section-head">
              <h2 className="card-title">{t('fac.hours')}</h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setHoursDraft(db.hours.map((h) => ({ ...h })))}>
                {t('fac.editHours')}
              </button>
            </div>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t('fac.day')}</th>
                    <th>{t('fac.opens')}</th>
                    <th>{t('fac.closes')}</th>
                    <th>{t('col.status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {DAY_ORDER.map((i) => {
                    const d = db.hours[i];
                    return (
                      <tr key={i}>
                        <td className="strong">{t(`day.${i}` as 'day.0')}</td>
                        <td className="tabular">{hoursLabel(d) ?? hh(d.open)}</td>
                        <td className="tabular">{hoursLabel(d) ?? hh(d.close)}</td>
                        <td>{d.closed ? <Badge tone="danger">{t('fac.closed')}</Badge> : <Badge tone="success">{t('fac.open')}</Badge>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card card-pad">
            <div className="card-head">
              <h2 className="card-title">{t('fac.rules')}</h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setRulesDraft(structuredClone(db.rules))}>
                {t('fac.editRules')}
              </button>
            </div>
            <dl className="kv rules-kv">
              <div className="kv-row">
                <dt>{t('fac.slotLength')}</dt>
                <dd>{t('book.hour1', { n: 1 })}</dd>
              </div>
              <div className="kv-row">
                <dt>{t('fac.maxPerMember')}</dt>
                <dd>{t('fac.hoursPerDay', { n: db.rules.maxHoursPerDay })}</dd>
              </div>
              <div className="kv-row">
                <dt>{t('fac.window')}</dt>
                <dd>{t('fac.daysAhead', { n: db.rules.windowDays })}</dd>
              </div>
              <div className="kv-row">
                <dt>{t('fac.cancelDeadline')}</dt>
                <dd>{t('fac.hoursBefore', { n: db.rules.cancelHours })}</dd>
              </div>
              {ACTIVITIES.map((a) => (
                <div className="kv-row" key={a}>
                  <dt>{t('fac.maxPlayers', { act: t(`act.${a}`) })}</dt>
                  <dd>{t('book.nPeople', { n: db.rules.maxParticipants[a] })}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

        <div className="stack" style={{ gap: 24 }}>
          <section className="card card-pad">
            <h2 className="card-title" style={{ marginBottom: 16 }}>{t('fac.closures')}</h2>
            {upcoming.length === 0 && past.length === 0 ? (
              <Empty icon={<CalendarX2 />} title={t('fac.noClosures')} />
            ) : (
              <ul className="closure-list">
                {[...upcoming, ...past].map((x) => {
                  const done = x.date < today;
                  return (
                    <li key={x.id} className={done ? 'is-done' : ''}>
                      <span className={`tile tile-sm ${done ? 'tile-neutral' : 'tile-warning'}`} aria-hidden="true">
                        <TriangleAlert />
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p className="person-name" style={{ whiteSpace: 'normal' }}>{x.reason}</p>
                        <p className="person-sub tabular">
                          {fmtDate(x.date, lang)} · {hh(x.start)} – {hh(x.end)}
                        </p>
                      </div>
                      {done ? (
                        <Badge tone="neutral">{t('fac.done')}</Badge>
                      ) : (
                        <button type="button" className="icon-btn" onClick={() => setToRemove(x.id)} aria-label={t('fac.removeClosure', { r: x.reason })}>
                          <Trash2 />
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="card card-pad" id="closure" style={{ scrollMarginTop: 96 }}>
            <h2 className="card-title" style={{ marginBottom: 16 }}>{t('fac.addClosure')}</h2>
            <form onSubmit={submitClosure} noValidate>
              <div className="field">
                <label className="label" htmlFor="c-date">{t('col.date')}</label>
                <input id="c-date" className="input" type="date" min={today} value={c.date} onChange={(e) => setC({ ...c, date: e.target.value })} aria-invalid={!!cErr.date} />
                {cErr.date && <FieldError>{cErr.date}</FieldError>}
              </div>
              <div className="row-2" style={{ marginTop: 16 }}>
                <div className="field">
                  <label className="label" htmlFor="c-start">{t('fac.start')}</label>
                  <select id="c-start" className="select tabular" value={c.start} onChange={(e) => setC({ ...c, start: e.target.value })}>
                    {Array.from({ length: DAY_LAST_HOUR - DAY_FIRST_HOUR }, (_, i) => DAY_FIRST_HOUR + i).map((h) => (
                      <option key={h} value={h}>{hh(h)}</option>
                    ))}
                  </select>
                </div>
                <div className="field" style={{ marginTop: 0 }}>
                  <label className="label" htmlFor="c-end">{t('fac.end')}</label>
                  <select id="c-end" className="select tabular" value={c.end} onChange={(e) => setC({ ...c, end: e.target.value })} aria-invalid={!!cErr.time}>
                    {Array.from({ length: DAY_LAST_HOUR - DAY_FIRST_HOUR }, (_, i) => DAY_FIRST_HOUR + 1 + i).map((h) => (
                      <option key={h} value={h}>{hh(h)}</option>
                    ))}
                  </select>
                </div>
              </div>
              {cErr.time && <div style={{ marginTop: 6 }}><FieldError>{cErr.time}</FieldError></div>}
              <div className="field" style={{ marginTop: 16 }}>
                <label className="label" htmlFor="c-reason">{t('fac.reason')}</label>
                <input id="c-reason" className="input" maxLength={60} value={c.reason} onChange={(e) => setC({ ...c, reason: e.target.value })} placeholder={t('fac.reasonPh')} aria-invalid={!!cErr.reason} />
                {cErr.reason && <FieldError>{cErr.reason}</FieldError>}
              </div>
              <div className="alert" style={{ marginTop: 16 }}>
                <Info aria-hidden="true" />
                <span>{t('fac.closureNote')}</span>
              </div>
              <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: 16 }}>
                {t('fac.saveClosure')}
              </button>
            </form>
          </section>
        </div>
      </div>

      <Modal
        open={!!hoursDraft}
        onClose={() => setHoursDraft(null)}
        title={t('fac.editHours')}
        width={560}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setHoursDraft(null)}>{t('common.cancel')}</button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                if (hoursDraft!.some((d) => !d.closed && d.close <= d.open)) {
                  toast(t('fac.errHours'), 'danger');
                  return;
                }
                kelolaJadwalOperasional(hoursDraft!);
                toast(t('fac.hoursSaved'));
                setHoursDraft(null);
              }}
            >
              {t('common.save')}
            </button>
          </>
        }
      >
        {hoursDraft && (
          <div className="hours-edit">
            {DAY_ORDER.map((i) => {
              const d = hoursDraft[i];
              const upd = (p: Partial<DayHours>) => setHoursDraft(hoursDraft.map((x, j) => (j === i ? { ...x, ...p } : x)));
              return (
                <div key={i} className="hours-row">
                  <span className="label">{t(`day.${i}` as 'day.0')}</span>
                  <select className="select select-sm tabular" value={d.open} disabled={d.closed} onChange={(e) => upd({ open: Number(e.target.value) })} aria-label={`${t(`day.${i}` as 'day.0')} ${t('fac.opens')}`}>
                    {HOURS.slice(0, -1).map((h) => <option key={h} value={h}>{hh(h)}</option>)}
                  </select>
                  <select className="select select-sm tabular" value={d.close} disabled={d.closed} onChange={(e) => upd({ close: Number(e.target.value) })} aria-label={`${t(`day.${i}` as 'day.0')} ${t('fac.closes')}`}>
                    {HOURS.slice(1).map((h) => <option key={h} value={h}>{hh(h)}</option>)}
                  </select>
                  <label className="check">
                    <input type="checkbox" checked={d.closed} onChange={(e) => upd({ closed: e.target.checked })} />
                    {t('fac.closed')}
                  </label>
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      <Modal
        open={!!rulesDraft}
        onClose={() => setRulesDraft(null)}
        title={t('fac.editRules')}
        width={520}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setRulesDraft(null)}>{t('common.cancel')}</button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const r = rulesDraft!;
                const nums = [r.maxHoursPerDay, r.windowDays, r.cancelHours, ...ACTIVITIES.map((a) => r.maxParticipants[a])];
                if (nums.some((n) => !Number.isInteger(n) || n < 0) || r.maxHoursPerDay < 1 || r.windowDays < 1) {
                  toast(t('fac.errRules'), 'danger');
                  return;
                }
                saveRules(r);
                toast(t('fac.rulesSaved'));
                setRulesDraft(null);
              }}
            >
              {t('common.save')}
            </button>
          </>
        }
      >
        {rulesDraft && (
          <div className="rules-edit">
            {(
              [
                ['maxHoursPerDay', 'fac.maxPerMember', 1, 8],
                ['windowDays', 'fac.window', 1, 30],
                ['cancelHours', 'fac.cancelDeadline', 0, 48],
              ] as const
            ).map(([k, label, min, max]) => (
              <div className="field" key={k}>
                <label className="label" htmlFor={`r-${k}`}>{t(label)}</label>
                <input id={`r-${k}`} className="input tabular" type="number" min={min} max={max} value={rulesDraft[k]} onChange={(e) => setRulesDraft({ ...rulesDraft, [k]: Number(e.target.value) })} />
              </div>
            ))}
            {ACTIVITIES.map((a) => (
              <div className="field" key={a}>
                <label className="label" htmlFor={`r-${a}`}>{t('fac.maxPlayers', { act: t(`act.${a}`) })}</label>
                <input id={`r-${a}`} className="input tabular" type="number" min={1} max={db.facility.capacity} value={rulesDraft.maxParticipants[a]} onChange={(e) => setRulesDraft({ ...rulesDraft, maxParticipants: { ...rulesDraft.maxParticipants, [a]: Number(e.target.value) } })} />
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal
        open={!!toRemove}
        onClose={() => setToRemove(null)}
        title={t('fac.removeTitle')}
        width={420}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setToRemove(null)} data-autofocus>{t('common.cancel')}</button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                removeClosure(toRemove!);
                toast(t('fac.removed'));
                setToRemove(null);
              }}
            >
              {t('fac.remove')}
            </button>
          </>
        }
      >
        <p className="muted">{t('fac.removeText')}</p>
      </Modal>
    </Page>
  );
}
