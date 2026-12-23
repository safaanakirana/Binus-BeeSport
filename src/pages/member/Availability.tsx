import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Building2, CalendarDays, ChevronLeft, ChevronRight, Info } from 'lucide-react';
import type { Activity, SlotState } from '../../lib/types';
import { buatPemesanan, isActive, cekKetersediaanFasilitas, useDB, type BookingError } from '../../lib/store';
import { addDays, fmtDate, fmtMonth, fmtWeekday, fromKey, hh, todayKey, weekStart } from '../../lib/date';
import { useI18n, type StringKey } from '../../lib/i18n';
import { ACTIVITIES, DAY_FIRST_HOUR, DAY_LAST_HOUR } from '../../lib/config';
import { Page, useMe } from '../../components/Shell';
import { Modal, useMediaQuery, useToast } from '../../components/ui';
import { ActivityIcon } from '../../components/icons';
import { SlotChip, SlotLegend } from './slots';

interface Sel {
  date: string;
  hours: number[];
}

export default function Availability() {
  const { t, lang } = useI18n();
  const me = useMe();
  const db = useDB((d) => d);
  const toast = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const wide = useMediaQuery('(min-width: 1200px)');

  const today = todayKey();
  const lastDay = addDays(today, db.rules.windowDays);
  const initialDate = params.get('date') && params.get('date')! >= today && params.get('date')! <= lastDay ? params.get('date')! : today;
  const initialHour = params.get('hour') ? Number(params.get('hour')) : null;

  const [week, setWeek] = useState(weekStart(initialDate));
  const [day, setDay] = useState(initialDate);
  const [sel, setSel] = useState<Sel | null>(() =>
    initialHour !== null && cekKetersediaanFasilitas(db, initialDate, initialHour, me.id) === 'available' ? { date: initialDate, hours: [initialHour] } : null,
  );
  const [activity, setActivity] = useState<Activity>('badminton');
  const [participants, setParticipants] = useState('2');
  const [notes, setNotes] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<BookingError[]>([]);
  const [sheet, setSheet] = useState(false);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(week, i)), [week]);
  const stripDays = useMemo(() => Array.from({ length: db.rules.windowDays + 1 }, (_, i) => addDays(today, i)), [today, db.rules.windowDays]);
  const hours = useMemo(() => Array.from({ length: DAY_LAST_HOUR - DAY_FIRST_HOUR }, (_, i) => DAY_FIRST_HOUR + i), []);

  const usedOn = (date: string) =>
    db.bookings.filter((b) => b.userId === me.id && b.date === date && isActive(b)).reduce((s, b) => s + b.end - b.start, 0);

  // a slot that became unavailable (another tab, admin closure) drops out of the selection
  useEffect(() => {
    if (sel && sel.hours.some((h) => cekKetersediaanFasilitas(db, sel.date, h, me.id) !== 'available')) setSel(null);
  }, [db, sel, me.id]);

  const stateOf = (date: string, h: number): SlotState | 'later' => {
    if (date > lastDay) return 'later';
    return cekKetersediaanFasilitas(db, date, h, me.id);
  };

  const toggle = (date: string, h: number) => {
    setErrors([]);
    const max = db.rules.maxHoursPerDay;
    const used = usedOn(date);
    if (!sel || sel.date !== date) {
      if (used >= max) {
        toast(t('err.maxHours', { max, used }), 'danger');
        return;
      }
      setSel({ date, hours: [h] });
      return;
    }
    const hs = [...sel.hours].sort((a, b) => a - b);
    if (hs.includes(h)) {
      const rest = h === hs[0] || h === hs[hs.length - 1] ? hs.filter((x) => x !== h) : [h];
      setSel(rest.length ? { date, hours: rest } : null);
      return;
    }
    const adjacent = h === hs[0] - 1 || h === hs[hs.length - 1] + 1;
    if (!adjacent) {
      setSel({ date, hours: [h] });
      return;
    }
    if (hs.length + 1 + used > max) {
      toast(t('err.maxHours', { max, used }), 'danger');
      return;
    }
    setSel({ date, hours: [...hs, h].sort((a, b) => a - b) });
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const res = buatPemesanan({
      userId: me.id,
      activity,
      date: sel?.date ?? day,
      hours: sel?.hours ?? [],
      participants: Number(participants),
      notes,
      agreed,
    });
    if (!res.ok) {
      setErrors(res.errors);
      return;
    }
    toast(t('book.toastDone', { id: res.booking.id }));
    navigate(`/app/bookings/${res.booking.id}`, { state: { fresh: true } });
  };

  const errText = (e: BookingError) => t(e.key as StringKey, e as unknown as Record<string, string | number>);
  const fieldErr = (k: BookingError['key']) => errors.find((e) => e.key === k);

  const sortedSel = sel ? [...sel.hours].sort((a, b) => a - b) : [];
  const start = sortedSel[0];
  const end = sortedSel.length ? sortedSel[sortedSel.length - 1] + 1 : undefined;
  const canPrev = week > weekStart(today);
  const canNext = addDays(week, 7) <= lastDay;

  const activityPicker = (
    <div className="chips" role="radiogroup" aria-label={t('book.activity')}>
      {ACTIVITIES.map((a) => (
        <button key={a} type="button" role="radio" aria-checked={activity === a} className="chip" onClick={() => setActivity(a)}>
          <ActivityIcon activity={a} size={16} />
          {t(`act.${a}`)}
        </button>
      ))}
    </div>
  );

  const form = (
    <form onSubmit={submit} noValidate className="book-form">
      <div className="book-fac">
        <span className="tile">
          <Building2 />
        </span>
        <div>
          <div className="person-name">{db.facility.name}</div>
          <div className="person-sub">{db.facility.location}</div>
        </div>
      </div>

      {sel ? (
        <dl className="kv book-summary">
          <div className="kv-row">
            <dt>{t('book.date')}</dt>
            <dd>{fmtDate(sel.date, lang)}</dd>
          </div>
          <div className="kv-row">
            <dt>{t('book.time')}</dt>
            <dd>
              {hh(start!)} – {hh(end!)}
            </dd>
          </div>
          <div className="kv-row">
            <dt>{t('book.duration')}</dt>
            <dd>{t(sortedSel.length === 1 ? 'book.hour1' : 'book.hours', { n: sortedSel.length })}</dd>
          </div>
        </dl>
      ) : (
        <div className={`book-summary book-empty${fieldErr('err.noSlots') ? ' is-error' : ''}`}>
          <CalendarDays aria-hidden="true" />
          <span>{t('book.pickSlots', { max: db.rules.maxHoursPerDay })}</span>
        </div>
      )}

      <div className="field">
        <span className="label" id="act-label">
          {t('book.activity')}
        </span>
        {activityPicker}
      </div>

      <div className="field">
        <label className="label" htmlFor="participants">
          {t('book.participants')}
        </label>
        <div className="input-suffix">
          <input
            id="participants"
            className="input tabular"
            type="number"
            inputMode="numeric"
            min={1}
            max={db.rules.maxParticipants[activity]}
            value={participants}
            onChange={(e) => setParticipants(e.target.value)}
            aria-invalid={!!fieldErr('err.participants')}
            aria-describedby="participants-hint"
          />
          <span aria-hidden="true">{t('book.people')}</span>
        </div>
        <span id="participants-hint" className="hint">
          {t('book.maxPeople', { n: db.rules.maxParticipants[activity] })}
        </span>
      </div>

      <div className="field">
        <label className="label" htmlFor="notes">
          {t('book.notes')} <span className="opt">({t('common.optional')})</span>
        </label>
        <input
          id="notes"
          className="input"
          maxLength={120}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={t('book.notesPh')}
        />
      </div>

      <div className="alert">
        <Info aria-hidden="true" />
        <span>{t('book.rulesLine', { max: db.rules.maxHoursPerDay, cancel: db.rules.cancelHours })}</span>
      </div>

      <label className="check">
        <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} aria-invalid={!!fieldErr('err.agree')} />
        {t('book.agree')}
      </label>

      {errors.length > 0 && (
        <div className="alert alert-danger" role="alert">
          <AlertCircle aria-hidden="true" />
          <ul>
            {errors.map((e, i) => (
              <li key={i}>{errText(e)}</li>
            ))}
          </ul>
        </div>
      )}

      <button type="submit" className="btn btn-primary btn-block">
        {t('book.confirm')}
      </button>
    </form>
  );

  return (
    <Page title={t('nav.availability')} crumbs={[{ label: t('nav.home'), to: '/app' }, { label: t('nav.availability') }]} search={{ placeholder: t('search.bookings'), to: '/app/bookings' }}>
      {wide ? (
        <div className="avail">
          <section className="card card-pad avail-grid-card" aria-label={t('book.weekGrid')}>
            <div className="avail-toolbar">
              <div className="inline wrap">
                <button type="button" className="icon-btn" onClick={() => setWeek(addDays(week, -7))} disabled={!canPrev} aria-label={t('book.prevWeek')}>
                  <ChevronLeft />
                </button>
                <span className="week-label tabular">
                  <CalendarDays aria-hidden="true" />
                  {fromKey(days[0]).getDate()} – {fmtDate(days[6], lang, 'day')} {fromKey(days[6]).getFullYear()}
                </span>
                <button type="button" className="icon-btn" onClick={() => setWeek(addDays(week, 7))} disabled={!canNext} aria-label={t('book.nextWeek')}>
                  <ChevronRight />
                </button>
              </div>
              <span className="hint">{t('book.oneSlot')}</span>
            </div>

            <div className="tt" role="grid" aria-label={t('book.weekGrid')}>
              <div className="tt-row tt-head" role="row">
                <span className="tt-time" role="columnheader">
                  {t('book.time')}
                </span>
                {days.map((d) => (
                  <span key={d} role="columnheader" className={`tt-day${d === today ? ' is-today' : ''}${sel?.date === d ? ' is-sel' : ''}`}>
                    <small>{fmtWeekday(d, lang)}</small>
                    <strong className="tabular">{fromKey(d).getDate()}</strong>
                  </span>
                ))}
              </div>
              {hours.map((h) => (
                <div className="tt-row" role="row" key={h}>
                  <span className="tt-time tabular" role="rowheader">
                    {hh(h)}
                  </span>
                  {days.map((d) => {
                    const s = stateOf(d, h);
                    const selected = sel?.date === d && sel.hours.includes(h);
                    return (
                      <span role="gridcell" key={d}>
                        {s === 'later' ? (
                          <span className="slot slot-later" aria-label={`${hh(h)} ${t('slot.later')}`}>
                            <span className="slot-label">—</span>
                          </span>
                        ) : (
                          <SlotChip compact hour={h} state={s} selected={selected} onClick={s === 'available' ? () => toggle(d, h) : undefined} />
                        )}
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
            <SlotLegend />
          </section>

          <aside className="card card-pad avail-panel" aria-label={t('book.details')}>
            <h2 className="card-title" style={{ fontSize: 18, marginBottom: 16 }}>
              {t('book.details')}
            </h2>
            {form}
          </aside>
        </div>
      ) : (
        <div className="avail-m">
          <div className="spread">
            <h2 className="card-title">{fmtMonth(day.slice(0, 7), lang)}</h2>
            <span className="hint">{t('book.oneSlot')}</span>
          </div>
          <div className="day-strip" role="tablist" aria-label={t('book.pickDay')}>
            {stripDays.map((d) => (
              <button
                key={d}
                type="button"
                role="tab"
                aria-selected={d === day}
                className={`day-btn${d === today ? ' is-today' : ''}`}
                onClick={() => setDay(d)}
              >
                <small>{fmtWeekday(d, lang)}</small>
                <strong className="tabular">{fromKey(d).getDate()}</strong>
              </button>
            ))}
          </div>

          <div className="card card-pad">
            <div className="spread" style={{ marginBottom: 12 }}>
              <h3 className="card-title" style={{ fontSize: 15 }}>
                {t('book.slotsOn', { date: fmtDate(day, lang) })}
              </h3>
            </div>
            {hours.every((h) => stateOf(day, h) === 'closed') ? (
              <p className="muted">{t('book.closedDay')}</p>
            ) : (
              <div className="slot-list">
                {hours.map((h) => {
                  const s = stateOf(day, h);
                  if (s === 'later') return null;
                  const selected = sel?.date === day && sel.hours.includes(h);
                  return <SlotChip key={h} hour={h} state={s} selected={selected} onClick={s === 'available' ? () => toggle(day, h) : undefined} />;
                })}
              </div>
            )}
            <SlotLegend />
          </div>

          <div className={`continue-bar${sel ? ' is-on' : ''}`} aria-hidden={!sel}>
            <div>
              <div className="hint">{t(sortedSel.length === 1 ? 'book.selected1' : 'book.selectedN', { n: sortedSel.length })}</div>
              <div className="person-name tabular">
                {sel ? `${fmtDate(sel.date, lang, 'day')} · ${hh(start!)} – ${hh(end!)}` : '—'}
              </div>
            </div>
            <button type="button" className="btn btn-primary" onClick={() => setSheet(true)} tabIndex={sel ? 0 : -1}>
              {t('common.continue')}
            </button>
          </div>

          <Modal open={sheet} onClose={() => setSheet(false)} title={t('book.details')} width={520}>
            {form}
          </Modal>
        </div>
      )}
    </Page>
  );
}
