import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Eye, FileSearch, Search } from 'lucide-react';
import type { Activity, Booking, BookingStatus } from '../../lib/types';
import { batalkanPemesanan, kelolaDataPemesanan, kelolaCatatanPemesanan, useDB, userById } from '../../lib/store';
import { addMonths, fmtDate, fmtDateTime, fmtMonth, hh, monthKey, slotDate, todayKey } from '../../lib/date';
import { useI18n } from '../../lib/i18n';
import { ACTIVITIES } from '../../lib/config';
import { Page } from '../../components/Shell';
import { Avatar, Empty, FieldError, Modal, Pager, StatusBadge, roleLabel, useMediaQuery, usePaged, useToast } from '../../components/ui';
import { ActivityIcon } from '../../components/icons';

type SF = 'all' | BookingStatus;

export default function Records() {
  const { t, lang } = useI18n();
  const toast = useToast();
  const db = useDB((d) => d);
  const [params] = useSearchParams();
  const narrow = useMediaQuery('(max-width: 900px)');
  const [status, setStatus] = useState<SF>((params.get('status') as SF) || 'all');
  const [month, setMonth] = useState(params.get('status') ? 'all' : monthKey(todayKey()));
  const [act, setAct] = useState<Activity | 'all'>('all');
  const [q, setQ] = useState(params.get('q') ?? '');
  const [openId, setOpenId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [cancelMode, setCancelMode] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonErr, setReasonErr] = useState('');

  const months = useMemo(() => {
    const now = monthKey(todayKey());
    return [addMonths(now, 1), now, addMonths(now, -1), addMonths(now, -2)];
  }, []);

  const needle = q.trim().toLowerCase();
  const base = db.bookings.filter((b) => {
    if (month !== 'all' && !b.date.startsWith(month)) return false;
    if (act !== 'all' && b.activity !== act) return false;
    if (needle) {
      const u = userById(db, b.userId);
      if (!b.id.toLowerCase().includes(needle) && !(u?.name.toLowerCase().includes(needle) ?? false)) return false;
    }
    return true;
  });
  const counts = { all: base.length, pending: 0, confirmed: 0, completed: 0, cancelled: 0 } as Record<SF, number>;
  base.forEach((b) => counts[b.status]++);
  const list = base.filter((b) => status === 'all' || b.status === status).sort((a, b) => (b.date + String(b.start).padStart(2, '0')).localeCompare(a.date + String(a.start).padStart(2, '0')));
  const paged = usePaged(list, 9, `${status}${month}${act}${needle}`);

  const current = openId ? db.bookings.find((b) => b.id === openId) ?? null : null;
  const cu = current ? userById(db, current.userId) : undefined;

  const open = (b: Booking) => {
    setOpenId(b.id);
    setNote(b.adminNote ?? '');
    setCancelMode(false);
    setReason('');
    setReasonErr('');
  };

  const exportCsv = async () => {
    const { downloadCsv } = await import('../../lib/export');
    downloadCsv(`BeeSport-bookings-${month}.csv`, [
      [t('col.bookingId'), t('col.member'), t('users.role'), t('col.date'), t('col.time'), t('col.activity'), t('col.people'), t('col.status'), t('cancel.reason'), t('records.note')],
      ...list.map((b) => {
        const u = userById(db, b.userId);
        return [b.id, u?.name ?? '', u ? roleLabel(u, t) : '', b.date, `${hh(b.start)}-${hh(b.end)}`, t(`act.${b.activity}`), b.participants, t(`status.${b.status}`), b.cancelReason ?? '', b.adminNote ?? ''];
      }),
    ]);
    toast(t('common.exported'));
  };

  const started = current ? slotDate(current.date, current.start).getTime() <= Date.now() : false;

  return (
    <Page title={t('nav.records')} crumbs={[{ label: t('nav.home'), to: '/admin' }, { label: t('nav.records') }]}>
      <div className="toolbar">
        <div className="chips" role="tablist" aria-label={t('col.status')}>
          {(['all', 'pending', 'confirmed', 'completed', 'cancelled'] as const).map((s) => (
            <button key={s} type="button" role="tab" className="chip" aria-selected={status === s} aria-pressed={status === s} onClick={() => setStatus(s)}>
              {t(s === 'all' ? 'common.all' : `status.${s}`)} <span className="count tabular">({counts[s]})</span>
            </button>
          ))}
        </div>
      </div>
      <div className="toolbar">
        <div className="toolbar-filters" style={{ marginLeft: 0 }}>
          <div className="input-icon search-inline">
            <Search aria-hidden="true" />
            <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search.records')} aria-label={t('search.records')} />
          </div>
          <select className="select select-sm" value={month} onChange={(e) => setMonth(e.target.value)} aria-label={t('common.month')}>
            <option value="all">{t('common.allMonths')}</option>
            {months.map((m) => (
              <option key={m} value={m}>{fmtMonth(m, lang)}</option>
            ))}
          </select>
          <select className="select select-sm" value={act} onChange={(e) => setAct(e.target.value as Activity | 'all')} aria-label={t('col.activity')}>
            <option value="all">{t('common.allActivities')}</option>
            {ACTIVITIES.map((a) => (
              <option key={a} value={a}>{t(`act.${a}`)}</option>
            ))}
          </select>
        </div>
        <button type="button" className="btn btn-primary" onClick={exportCsv} disabled={!list.length}>
          <Download aria-hidden="true" />
          {t('common.export')}
        </button>
      </div>

      {paged.total === 0 ? (
        <div className="card">
          <Empty icon={<FileSearch />} title={t('book.noneFound')} text={t('records.noneText')} />
        </div>
      ) : narrow ? (
        <ul className="mlist">
          {paged.slice.map((b) => {
            const u = userById(db, b.userId);
            return (
              <li key={b.id}>
                <button type="button" className="mrow mrow-btn" onClick={() => open(b)}>
                  <span className="mrow-top">
                    <span className="person">
                      {u && <Avatar user={u} size="sm" me={u.id === 'u-dhesaja'} />}
                      <span style={{ minWidth: 0, textAlign: 'left' }}>
                        <span className="person-name" style={{ display: 'block' }}>{u?.name}</span>
                        <span className="person-sub tabular" style={{ display: 'block' }}>{b.id}</span>
                      </span>
                    </span>
                    <StatusBadge status={b.status} />
                  </span>
                  <span className="mrow-meta tabular">
                    <span>{fmtDate(b.date, lang)}</span>
                    <span>{hh(b.start)}–{hh(b.end)}</span>
                    <span>{t(`act.${b.activity}`)}</span>
                    <span>{t('book.nPeople', { n: b.participants })}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{t('col.bookingId')}</th>
                <th>{t('col.member')}</th>
                <th>{t('col.date')}</th>
                <th>{t('col.time')}</th>
                <th>{t('col.activity')}</th>
                <th>{t('col.people')}</th>
                <th>{t('col.status')}</th>
                <th className="right"><span className="sr-only">{t('col.action')}</span></th>
              </tr>
            </thead>
            <tbody>
              {paged.slice.map((b) => {
                const u = userById(db, b.userId);
                return (
                  <tr key={b.id}>
                    <td className="strong tabular">{b.id}</td>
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
                    <td className="tabular">{fmtDate(b.date, lang)}</td>
                    <td className="tabular">{hh(b.start)}–{hh(b.end)}</td>
                    <td>
                      <span className="cell-act">
                        <ActivityIcon activity={b.activity} />
                        {t(`act.${b.activity}`)}
                      </span>
                    </td>
                    <td className="tabular">{b.participants}</td>
                    <td><StatusBadge status={b.status} /></td>
                    <td>
                      <div className="actions">
                        <button type="button" className="icon-btn" onClick={() => open(b)} aria-label={t('records.viewId', { id: b.id })}>
                          <Eye />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {paged.total > 0 && (
        <Pager page={paged.page} pages={paged.pages} setPage={paged.setPage} info={t('records.showing', { from: paged.from, to: paged.to, total: paged.total })} />
      )}

      <Modal
        open={!!current}
        onClose={() => setOpenId(null)}
        title={current ? current.id : ''}
        width={540}
        footer={
          current && (
            cancelMode ? (
              <>
                <button type="button" className="btn btn-outline" onClick={() => setCancelMode(false)}>{t('common.back')}</button>
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => {
                    if (reason.trim().length < 3) {
                      setReasonErr(t('cancel.errReason'));
                      return;
                    }
                    batalkanPemesanan(current.id, reason, 'admin');
                    toast(t('records.cancelled', { id: current.id }));
                    setCancelMode(false);
                  }}
                >
                  {t('cancel.yes')}
                </button>
              </>
            ) : (
              <>
                {(current.status === 'pending' || current.status === 'confirmed') && (
                  <button type="button" className="btn btn-outline-danger" onClick={() => setCancelMode(true)}>
                    {t('records.cancelBooking')}
                  </button>
                )}
                {current.status === 'pending' && (
                  <button type="button" className="btn btn-primary" onClick={() => { kelolaDataPemesanan(current.id, 'confirmed'); toast(t('records.confirmed', { id: current.id })); }}>
                    {t('records.confirm')}
                  </button>
                )}
                {current.status === 'confirmed' && started && (
                  <button type="button" className="btn btn-primary" onClick={() => { kelolaDataPemesanan(current.id, 'completed'); toast(t('records.completed', { id: current.id })); }}>
                    {t('records.markDone')}
                  </button>
                )}
                {(current.status === 'completed' || current.status === 'cancelled' || (current.status === 'confirmed' && !started)) && (
                  <button type="button" className="btn btn-outline" onClick={() => setOpenId(null)}>{t('common.close')}</button>
                )}
              </>
            )
          )
        }
      >
        {current && cu && (
          <div className="stack">
            <div className="spread">
              <div className="person">
                <Avatar user={cu} me={cu.id === 'u-dhesaja'} />
                <div style={{ minWidth: 0 }}>
                  <div className="person-name">{cu.name}</div>
                  <div className="person-sub">{cu.email} · {roleLabel(cu, t)}</div>
                </div>
              </div>
              <StatusBadge status={current.status} />
            </div>
            <dl className="kv detail-box">
              <div className="kv-row"><dt>{t('col.activity')}</dt><dd>{t(`act.${current.activity}`)}</dd></div>
              <div className="kv-row"><dt>{t('col.date')}</dt><dd>{fmtDate(current.date, lang, 'long')}</dd></div>
              <div className="kv-row"><dt>{t('col.time')}</dt><dd>{hh(current.start)} – {hh(current.end)}</dd></div>
              <div className="kv-row"><dt>{t('book.participants')}</dt><dd>{current.participants}</dd></div>
              <div className="kv-row"><dt>{t('proof.bookedOn')}</dt><dd>{fmtDateTime(current.createdAt, lang)}</dd></div>
              {current.notes && <div className="kv-row"><dt>{t('book.notes')}</dt><dd>{current.notes}</dd></div>}
              {current.cancelReason && <div className="kv-row"><dt>{t('cancel.reason')}</dt><dd>{current.cancelReason}</dd></div>}
            </dl>
            {cancelMode ? (
              <div className="field">
                <label className="label" htmlFor="adm-reason">{t('cancel.reason')}</label>
                <input id="adm-reason" className="input" value={reason} onChange={(e) => { setReason(e.target.value); setReasonErr(''); }} placeholder={t('records.reasonPh')} aria-invalid={!!reasonErr} data-autofocus />
                {reasonErr ? <FieldError>{reasonErr}</FieldError> : <span className="hint">{t('records.cancelHint')}</span>}
              </div>
            ) : (
              <div className="field">
                <label className="label" htmlFor="adm-note">{t('records.note')} <span className="opt">({t('records.noteHint')})</span></label>
                <textarea id="adm-note" className="textarea" rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('records.notePh')} />
                <div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    disabled={note.trim() === (current.adminNote ?? '')}
                    onClick={() => { kelolaCatatanPemesanan(current.id, note); toast(t('records.noteSaved')); }}
                  >
                    {t('records.saveNote')}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </Page>
  );
}
