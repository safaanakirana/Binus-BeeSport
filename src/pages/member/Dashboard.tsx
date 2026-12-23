import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, ChevronRight, Clock, MapPin } from 'lucide-react';
import { freeSlotsLeft, hoursFor, cekJamOperasional, closureAt, cekKetersediaanFasilitas, useDB } from '../../lib/store';
import { addDays, fmtDate, fmtMonthShort, hh, fromKey, todayKey } from '../../lib/date';
import { useI18n } from '../../lib/i18n';
import { ACTIVITIES } from '../../lib/config';
import { Page, useMe } from '../../components/Shell';
import { Badge, Empty, StatusBadge } from '../../components/ui';
import { ActivityIcon } from '../../components/icons';
import { BadmintonCourt, BasketballHalfCourt } from '../../components/Court';
import { NotifList } from '../shared/Notifications';
import { SlotChip } from './slots';

export default function MemberDashboard() {
  const { t, lang } = useI18n();
  const me = useMe();
  const navigate = useNavigate();
  const db = useDB((d) => d);
  const today = todayKey();

  // show today, or the next day the hall opens
  let day = today;
  for (let i = 0; i < 7 && hoursFor(db, day).closed; i++) day = addDays(day, 1);
  const free = freeSlotsLeft(db, today);
  const h = new Date().getHours();
  const openNow = cekJamOperasional(db, today, h) && !closureAt(db, today, h);

  const upcoming = db.bookings
    .filter((b) => b.userId === me.id && (b.status === 'confirmed' || b.status === 'pending'))
    .sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start))
    .slice(0, 3);
  const notifs = db.notifications.filter((n) => n.userId === me.id).slice(0, 3);
  const dh = hoursFor(db, day);
  const slots: number[] = [];
  for (let x = dh.open; x < dh.close; x++) slots.push(x);

  const greet = h < 11 ? 'dash.morning' : h < 15 ? 'dash.afternoon' : h < 19 ? 'dash.evening' : 'dash.night';
  const wk = db.hours[1];
  const sat = db.hours[6];

  return (
    <Page title={t('nav.dashboard')} crumbs={[{ label: t('nav.home') }, { label: t('nav.dashboard') }]} search={{ placeholder: t('search.bookings'), to: '/app/bookings' }}>
      <section className="hero">
        <div className="hero-text">
          <p className="hero-eyebrow">{t(greet)}</p>
          <h2 className="hero-title">{me.name}</h2>
          <p className="hero-sub">
            {free > 0 ? t('dash.freeToday', { n: free }) : t('dash.noneToday')}
          </p>
          <div className="hero-actions">
            <Link to="/app/availability" className="btn btn-accent">
              {t('dash.bookSlot')}
            </Link>
            <Link to="/app/bookings" className="btn btn-outline-light">
              {t('dash.viewBookings')}
            </Link>
          </div>
        </div>
        <BadmintonCourt className="hero-court" />
      </section>

      <div className="grid-main">
        <article className="card facility">
          <div className="facility-visual">
            <BasketballHalfCourt className="facility-court" />

          </div>
          <div className="facility-body">
            <div className="spread">
              <h2 className="card-title" style={{ fontSize: 20 }}>{db.facility.name}</h2>
              {openNow ? <Badge tone="success">{t('fac.openNow')}</Badge> : <Badge tone="neutral">{t('fac.closedNow')}</Badge>}
            </div>
            <ul className="facility-meta">
              <li>
                <MapPin aria-hidden="true" />
                {db.facility.location} · {t('fac.indoor')}
              </li>
              <li>
                <Clock aria-hidden="true" />
                <span className="tabular">
                  {t('fac.hoursLine', { wo: hh(wk.open), wc: hh(wk.close), so: hh(sat.open), sc: hh(sat.close) })}
                </span>
              </li>
            </ul>
            <div className="chips">
              {ACTIVITIES.map((a) => (
                <span key={a} className="chip chip-static">
                  <ActivityIcon activity={a} size={16} />
                  {t(`act.${a}`)}
                </span>
              ))}
            </div>
            <div>
              <Link to="/app/availability" className="btn btn-primary">
                {t('dash.checkAvail')}
              </Link>
            </div>
          </div>
        </article>

        <article className="card card-pad">
          <div className="card-head">
            <h2 className="card-title">{t('dash.upcoming')}</h2>
            <Link to="/app/bookings" className="link-btn">
              {t('common.seeAll')}
            </Link>
          </div>
          {upcoming.length === 0 ? (
            <Empty icon={<CalendarDays />} title={t('book.noUpcoming')} text={t('book.noUpcomingText')} />
          ) : (
            <ul className="up-list">
              {upcoming.map((b) => (
                <li key={b.id}>
                  <Link to={`/app/bookings/${b.id}`} className="up-item">
                    <span className="date-chip">
                      <small>{fmtMonthShort(b.date, lang)}</small>
                      <strong>{fromKey(b.date).getDate()}</strong>
                    </span>
                    <span className="up-main">
                      <span className="cell-act">
                        <ActivityIcon activity={b.activity} />
                        {t(`act.${b.activity}`)}
                      </span>
                      <span className="person-sub tabular">
                        {fmtDate(b.date, lang).split(',')[0]} · {hh(b.start)} – {hh(b.end)}
                      </span>
                    </span>
                    <StatusBadge status={b.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="card card-pad">
          <div className="card-head">
            <div>
              <h2 className="card-title">{day === today ? t('dash.todayAvail') : t('dash.nextAvail')}</h2>
              <p className="card-sub">{fmtDate(day, lang, 'long')}</p>
            </div>
            <Link to={`/app/availability?date=${day}`} className="link-btn">
              {t('dash.fullSchedule')}
              <ChevronRight aria-hidden="true" />
            </Link>
          </div>
          <div className="slot-grid">
            {slots.map((x) => {
              const s = cekKetersediaanFasilitas(db, day, x, me.id);
              return (
                <SlotChip
                  key={x}
                  hour={x}
                  state={s}
                  onClick={s === 'available' ? () => navigate(`/app/availability?date=${day}&hour=${x}`) : undefined}
                />
              );
            })}
          </div>
        </article>

        <article className="card card-pad">
          <div className="card-head">
            <h2 className="card-title">{t('nav.notifications')}</h2>
            <Link to="/app/notifications" className="link-btn">
              {t('common.viewAll')}
            </Link>
          </div>
          <NotifList items={notifs} compact />
        </article>
      </div>
    </Page>
  );
}
