import { Link } from 'react-router-dom';
import { Building2, CalendarDays, CalendarX2, ChartColumn, Check, TriangleAlert, TrendingDown, TrendingUp, UserRoundPlus, UsersRound, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { displayJadwalHarian, hitungPemakaianFasilitas, hoursFor, kelolaFasilitas, useDB, userById } from '../../lib/store';
import { addDays, fmtDate, fmtRelative, hh, monthKey, todayKey } from '../../lib/date';
import { useI18n } from '../../lib/i18n';
import { Page } from '../../components/Shell';
import { Avatar, Badge, Empty, StatusBadge, roleLabel, useToast } from '../../components/ui';
import { ActivityIcon } from '../../components/icons';

export function Kpi({ label, value, icon, tone, delta }: { label: string; value: ReactNode; icon: ReactNode; tone?: string; delta?: { text: string; dir?: 'up' | 'down' } }) {
  return (
    <div className="card kpi">
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        <span className={`tile tile-sm${tone ? ` tile-${tone}` : ''}`}>{icon}</span>
      </div>
      <div className="kpi-value">{value}</div>
      {delta && (
        <div className={`kpi-delta${delta.dir ? ` ${delta.dir}` : ''}`}>
          {delta.dir === 'up' && <TrendingUp aria-hidden="true" />}
          {delta.dir === 'down' && <TrendingDown aria-hidden="true" />}
          {delta.text}
        </div>
      )}
    </div>
  );
}

export default function AdminDashboard() {
  const { t, lang } = useI18n();
  const toast = useToast();
  const db = useDB((d) => d);
  const today = todayKey();
  const [st, sy, sw] = hitungPemakaianFasilitas(db, [today, addDays(today, -1), addDays(today, -7)]);
  const members = db.users.filter((u) => u.role === 'member');
  const activeMembers = members.filter((u) => u.status === 'active').length;
  const newThisMonth = members.filter((u) => u.createdAt.startsWith(monthKey(today))).length;
  const schedule = displayJadwalHarian(db, today);
  const pending = db.bookings.filter((b) => b.status === 'pending').length;
  const recent = [...db.bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const dh = hoursFor(db, today);
  const diff = st.bookings - sy.bookings;
  const udiff = Math.round((st.utilization - sw.utilization) * 100);

  return (
    <Page title={t('nav.dashboard')} crumbs={[{ label: t('nav.home') }, { label: t('nav.dashboard') }]} search={{ placeholder: t('search.records'), to: '/admin/records' }}>
      <div className="kpis">
        <Kpi
          label={t('admin.todayBookings')}
          value={st.bookings}
          icon={<CalendarDays />}
          delta={{ text: t('admin.vsYesterday', { n: `${diff >= 0 ? '+' : ''}${diff}` }), dir: diff > 0 ? 'up' : diff < 0 ? 'down' : undefined }}
        />
        <Kpi label={t('admin.activeMembers')} value={activeMembers.toLocaleString(lang === 'id' ? 'id-ID' : 'en-GB')} icon={<UsersRound />} delta={{ text: t('admin.newThisMonth', { n: newThisMonth }) }} />
        <Kpi
          label={t('admin.utilization')}
          value={`${Math.round(st.utilization * 100)}%`}
          icon={<ChartColumn />}
          tone="success"
          delta={{ text: t('admin.vsLastWeek', { n: `${udiff >= 0 ? '+' : ''}${udiff}` }), dir: udiff > 0 ? 'up' : udiff < 0 ? 'down' : undefined }}
        />
        <Kpi label={t('admin.cancelToday')} value={st.cancelled} icon={<CalendarX2 />} tone="danger" delta={{ text: t('admin.ofBookings', { n: st.bookings + st.cancelled }) }} />
      </div>

      <div className="grid-side" style={{ marginTop: 24 }}>
        <section>
          <div className="section-head">
            <div>
              <h2 className="card-title">{t('admin.todaySchedule')}</h2>
              <p className="card-sub">
                {db.facility.name} · {fmtDate(today, lang)}
              </p>
            </div>
            <Link to="/admin/records" className="btn btn-outline btn-sm">
              {t('admin.viewRecords')}
            </Link>
          </div>
          {schedule.length === 0 ? (
            <div className="card">
              <Empty icon={<CalendarDays />} title={dh.closed ? t('admin.closedToday') : t('admin.noBookingsToday')} />
            </div>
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
                  {schedule.map((b) => {
                    const u = userById(db, b.userId);
                    return (
                      <tr key={b.id}>
                        <td className="strong tabular">
                          {hh(b.start)}–{hh(b.end)}
                        </td>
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
                        <td>
                          <span className="cell-act">
                            <ActivityIcon activity={b.activity} />
                            {t(`act.${b.activity}`)}
                          </span>
                        </td>
                        <td className="tabular">{b.participants}</td>
                        <td>
                          <StatusBadge status={b.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="stack">
          <section className="card card-pad">
            <div className="card-head">
              <h2 className="card-title">{t('admin.facilityStatus')}</h2>
              {db.facility.isOpen ? <Badge tone="success">{t('fac.open')}</Badge> : <Badge tone="danger">{t('fac.closed')}</Badge>}
            </div>
            <div className="spread" style={{ alignItems: 'flex-start' }}>
              <div className="person" style={{ alignItems: 'flex-start' }}>
                <span className="tile">
                  <Building2 />
                </span>
                <div>
                  <div className="person-name">{db.facility.name}</div>
                  <div className="person-sub" style={{ whiteSpace: 'normal' }}>
                    {dh.closed ? t('fac.closedToday') : t('fac.openRange', { o: hh(dh.open), c: hh(dh.close) })}
                  </div>
                </div>
              </div>
              <label className="switch" title={t('admin.toggleOpen')}>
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
            {pending > 0 && (
              <Link to="/admin/records?status=pending" className="alert alert-warning pending-link" style={{ marginTop: 16 }}>
                <TriangleAlert aria-hidden="true" />
                <span>{t('admin.pendingAlert', { n: pending })}</span>
              </Link>
            )}
            <hr className="divider" />
            <p className="label" style={{ marginBottom: 10 }}>
              {t('admin.quick')}
            </p>
            <div className="stack" style={{ gap: 10 }}>
              <Link to="/admin/facility#closure" className="btn btn-primary btn-block">
                {t('admin.addClosure')}
              </Link>
              <Link to="/admin/users" className="btn btn-outline btn-block">
                {t('admin.manageUsers')}
              </Link>
            </div>
          </section>

          <section className="card card-pad">
            <h2 className="card-title" style={{ marginBottom: 12 }}>
              {t('admin.recent')}
            </h2>
            <ul className="activity-feed">
              {recent.map((b) => {
                const u = userById(db, b.userId);
                const tone = b.status === 'cancelled' ? 'danger' : b.status === 'pending' ? 'warning' : 'success';
                return (
                  <li key={b.id}>
                    <span className={`tile tile-sm tile-${tone}`} aria-hidden="true">
                      {b.status === 'cancelled' ? <X /> : b.status === 'pending' ? <UserRoundPlus /> : <Check />}
                    </span>
                    <div>
                      <p className="feed-text">
                        {t(b.status === 'cancelled' ? 'admin.feedCancelled' : b.status === 'pending' ? 'admin.feedPending' : 'admin.feedBooked', {
                          name: u?.name ?? '—',
                          act: t(`act.${b.activity}`),
                          time: hh(b.start),
                        })}
                      </p>
                      <p className="person-sub">
                        {b.id} · {fmtRelative(b.createdAt, lang)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </Page>
  );
}
