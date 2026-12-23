import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CalendarX2, Search, TriangleAlert } from 'lucide-react';
import type { Activity, Booking } from '../../lib/types';
import { batalkanPemesanan, canCancel, riwayatPemesanan, useDB } from '../../lib/store';
import { addMonths, fmtDate, fmtMonth, hh, monthKey, todayKey } from '../../lib/date';
import { useI18n } from '../../lib/i18n';
import { ACTIVITIES } from '../../lib/config';
import { Page, useMe } from '../../components/Shell';
import { Empty, FieldError, Modal, Pager, Seg, StatusBadge, useMediaQuery, usePaged, useToast } from '../../components/ui';
import { ActivityIcon } from '../../components/icons';

type Tab = 'upcoming' | 'history' | 'cancelled';
const REASONS = ['cancel.r1', 'cancel.r2', 'cancel.r3'] as const;

export default function MyBookings() {
  const { t, lang } = useI18n();
  const me = useMe();
  const db = useDB((d) => d);
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const narrow = useMediaQuery('(max-width: 900px)');
  const [tab, setTab] = useState<Tab>((params.get('tab') as Tab) || 'upcoming');
  const [month, setMonth] = useState('all');
  const [act, setAct] = useState<Activity | 'all'>('all');
  const q = (params.get('q') ?? '').trim().toLowerCase();
  const [cancelling, setCancelling] = useState<Booking | null>(null);
  const [reason, setReason] = useState('');
  const [reasonErr, setReasonErr] = useState('');

  const mine = useMemo(() => riwayatPemesanan(db, me.id), [db, me.id]);
  const groups = useMemo(() => {
    const up = mine.filter((b) => b.status === 'confirmed' || b.status === 'pending').sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
    const hist = mine.filter((b) => b.status === 'completed').sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
    const can = mine.filter((b) => b.status === 'cancelled').sort((a, b) => (b.date + b.start).localeCompare(a.date + a.start));
    return { upcoming: up, history: hist, cancelled: can };
  }, [mine]);

  const months = useMemo(() => {
    const now = monthKey(todayKey());
    return Array.from({ length: 4 }, (_, i) => addMonths(now, -i));
  }, []);

  const list = groups[tab].filter(
    (b) =>
      (month === 'all' || b.date.startsWith(month)) &&
      (act === 'all' || b.activity === act) &&
      (!q || b.id.toLowerCase().includes(q) || t(`act.${b.activity}`).toLowerCase().includes(q)),
  );
  const paged = usePaged(list, 8, `${tab}${month}${act}${q}`);

  const openCancel = (b: Booking) => {
    setCancelling(b);
    setReason('');
    setReasonErr('');
  };
  const confirmCancel = () => {
    if (!cancelling) return;
    if (reason.trim().length < 3) {
      setReasonErr(t('cancel.errReason'));
      return;
    }
    if (!canCancel(db, cancelling)) {
      setReasonErr(t('cancel.errLate', { h: db.rules.cancelHours }));
      return;
    }
    batalkanPemesanan(cancelling.id, reason, 'member');
    toast(t('cancel.toast', { id: cancelling.id }));
    setCancelling(null);
  };

  const actions = (b: Booking) => (
    <>
      {b.status !== 'cancelled' && (
        <Link to={`/app/bookings/${b.id}`} className="btn btn-outline btn-sm">
          {t('book.viewProof')}
        </Link>
      )}
      {(b.status === 'confirmed' || b.status === 'pending') &&
        (canCancel(db, b) ? (
          <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => openCancel(b)}>
            {t('common.cancel')}
          </button>
        ) : (
          <span className="cell-muted" title={t('cancel.errLate', { h: db.rules.cancelHours })}>
            {t('cancel.closed')}
          </span>
        ))}
      {b.status === 'cancelled' && <span className="cell-muted">{t('cancel.reasonShort', { r: b.cancelReason ?? '—' })}</span>}
    </>
  );

  const clearSearch = () => {
    params.delete('q');
    setParams(params, { replace: true });
  };

  return (
    <Page title={t('nav.myBookings')} crumbs={[{ label: t('nav.home'), to: '/app' }, { label: t('nav.myBookings') }]} search={{ placeholder: t('search.bookings'), to: '/app/bookings' }}>
      <div className="toolbar">
        <Seg<Tab>
          label={t('nav.myBookings')}
          value={tab}
          onChange={setTab}
          options={[
            { value: 'upcoming', label: `${t('book.tabUpcoming')} (${groups.upcoming.length})` },
            { value: 'history', label: `${t('book.tabHistory')} (${groups.history.length})` },
            { value: 'cancelled', label: `${t('book.tabCancelled')} (${groups.cancelled.length})` },
          ]}
        />
        <div className="toolbar-filters">
          <select className="select select-sm" value={month} onChange={(e) => setMonth(e.target.value)} aria-label={t('common.month')}>
            <option value="all">{t('common.allMonths')}</option>
            {months.map((m) => (
              <option key={m} value={m}>
                {fmtMonth(m, lang)}
              </option>
            ))}
          </select>
          <select className="select select-sm" value={act} onChange={(e) => setAct(e.target.value as Activity | 'all')} aria-label={t('book.activity')}>
            <option value="all">{t('common.allActivities')}</option>
            {ACTIVITIES.map((a) => (
              <option key={a} value={a}>
                {t(`act.${a}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {q && (
        <div className="alert alert-neutral" style={{ marginBottom: 16 }}>
          <Search aria-hidden="true" />
          <span style={{ flex: 1 }}>{t('search.resultsFor', { q })}</span>
          <button type="button" className="link-btn" onClick={clearSearch}>
            {t('search.clear')}
          </button>
        </div>
      )}

      <section className="card card-pad">
        {paged.total === 0 ? (
          <Empty
            icon={<CalendarX2 />}
            title={tab === 'upcoming' ? t('book.noUpcoming') : t('book.noneFound')}
            text={tab === 'upcoming' ? t('book.noUpcomingText') : t('book.noneFoundText')}
            action={
              tab === 'upcoming' ? (
                <Link to="/app/availability" className="btn btn-primary">
                  {t('dash.bookSlot')}
                </Link>
              ) : undefined
            }
          />
        ) : narrow ? (
          <ul className="mlist">
            {paged.slice.map((b) => (
              <li key={b.id} className="mrow">
                <div className="mrow-top">
                  <div>
                    <div className="cell-act">
                      <ActivityIcon activity={b.activity} />
                      {t(`act.${b.activity}`)}
                    </div>
                    <div className="person-sub tabular">{b.id}</div>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <div className="mrow-meta tabular">
                  <span>{fmtDate(b.date, lang)}</span>
                  <span>
                    {hh(b.start)} – {hh(b.end)}
                  </span>
                  <span>{t('book.nPeople', { n: b.participants })}</span>
                </div>
                <div className="mrow-actions">{actions(b)}</div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('col.bookingId')}</th>
                  <th>{t('col.activity')}</th>
                  <th>{t('col.date')}</th>
                  <th>{t('col.time')}</th>
                  <th>{t('col.people')}</th>
                  <th>{t('col.status')}</th>
                  <th className="right">{t('col.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {paged.slice.map((b) => (
                  <tr key={b.id}>
                    <td className="strong tabular">{b.id}</td>
                    <td>
                      <span className="cell-act">
                        <ActivityIcon activity={b.activity} />
                        {t(`act.${b.activity}`)}
                      </span>
                    </td>
                    <td className="tabular">{fmtDate(b.date, lang)}</td>
                    <td className="tabular">
                      {hh(b.start)} – {hh(b.end)}
                    </td>
                    <td className="tabular">{b.participants}</td>
                    <td>
                      <StatusBadge status={b.status} />
                    </td>
                    <td>
                      <div className="actions">{actions(b)}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {paged.total > 0 && (
          <Pager page={paged.page} pages={paged.pages} setPage={paged.setPage} info={t('common.showing', { from: paged.from, to: paged.to, total: paged.total })} />
        )}
      </section>

      <Modal
        open={!!cancelling}
        onClose={() => setCancelling(null)}
        width={460}
        labelledBy="cancel-title"
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setCancelling(null)} data-autofocus>
              {t('cancel.keep')}
            </button>
            <button type="button" className="btn btn-danger" onClick={confirmCancel}>
              {t('cancel.yes')}
            </button>
          </>
        }
      >
        {cancelling && (
          <div className="cancel-body">
            <span className="tile tile-danger cancel-icon">
              <TriangleAlert />
            </span>
            <h2 id="cancel-title" className="modal-title">
              {t('cancel.title')}
            </h2>
            <p className="muted tabular">
              {t(`act.${cancelling.activity}`)} · {fmtDate(cancelling.date, lang)} · {hh(cancelling.start)} – {hh(cancelling.end)}
              <br />
              {t('col.bookingId')} {cancelling.id}
            </p>
            <div className="field" style={{ textAlign: 'left', marginTop: 8 }}>
              <label className="label" htmlFor="reason">
                {t('cancel.reason')}
              </label>
              <div className="chips">
                {REASONS.map((r) => (
                  <button key={r} type="button" className="chip" aria-pressed={reason === t(r)} onClick={() => { setReason(t(r)); setReasonErr(''); }}>
                    {t(r)}
                  </button>
                ))}
              </div>
              <input
                id="reason"
                className="input"
                value={reason}
                onChange={(e) => { setReason(e.target.value); setReasonErr(''); }}
                placeholder={t('cancel.reasonPh')}
                maxLength={100}
                aria-invalid={!!reasonErr}
              />
              {reasonErr && <FieldError>{reasonErr}</FieldError>}
            </div>
            <div className="alert alert-neutral" style={{ textAlign: 'left' }}>
              <TriangleAlert aria-hidden="true" />
              <span>{t('cancel.note')}</span>
            </div>
          </div>
        )}
      </Modal>
    </Page>
  );
}
