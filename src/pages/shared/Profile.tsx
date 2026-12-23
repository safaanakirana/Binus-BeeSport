import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, LogOut, RotateCcw } from 'lucide-react';
import { logout, resetDemo, useDB } from '../../lib/store';
import { fmtDateTime, hh } from '../../lib/date';
import { useI18n } from '../../lib/i18n';
import { LangSwitch, Page, homeFor, useMe } from '../../components/Shell';
import { Avatar, Modal, roleLabel, useToast } from '../../components/ui';

export default function Profile() {
  const { t, lang } = useI18n();
  const me = useMe();
  const toast = useToast();
  const navigate = useNavigate();
  const db = useDB((d) => d);
  const [confirmReset, setConfirmReset] = useState(false);

  const mine = db.bookings.filter((b) => b.userId === me.id);
  const played = mine.filter((b) => b.status === 'completed');
  const hoursPlayed = played.reduce((s, b) => s + b.end - b.start, 0);
  const cancelled = mine.filter((b) => b.status === 'cancelled').length;
  const wk = db.hours[1];
  const sat = db.hours[6];

  return (
    <Page title={t('nav.profile')} crumbs={[{ label: t('nav.home'), to: homeFor[me.role] }, { label: t('nav.profile') }]} narrow>
      <section className="card profile-head">
        <Avatar user={me} me={me.role === 'member'} size="lg" />
        <div>
          <h2 className="profile-name">{me.name}</h2>
          <p className="muted">
            {roleLabel(me, t)} · {me.role === 'member' ? (me.memberType === 'Student' ? 'NIM' : 'NIP') : 'ID'} {me.idNumber}
          </p>
        </div>
        {me.role === 'member' && (
          <dl className="profile-stats">
            <div>
              <dd className="tabular">{mine.filter((b) => b.status !== 'cancelled').length}</dd>
              <dt>{t('profile.bookings')}</dt>
            </div>
            <div>
              <dd className="tabular">{hoursPlayed} h</dd>
              <dt>{t('profile.played')}</dt>
            </div>
            <div>
              <dd className="tabular">{cancelled}</dd>
              <dt>{t('profile.cancelled')}</dt>
            </div>
          </dl>
        )}
      </section>

      <div className="profile-grid">
        <section className="card card-pad">
          <h2 className="card-title" style={{ marginBottom: 16 }}>
            {t('profile.info')}
          </h2>
          <dl className="kv">
            <div className="kv-row">
              <dt>{t('users.name')}</dt>
              <dd>{me.name}</dd>
            </div>
            <div className="kv-row">
              <dt>{t('login.email')}</dt>
              <dd>{me.email}</dd>
            </div>
            <div className="kv-row">
              <dt>{t('users.role')}</dt>
              <dd>{roleLabel(me, t)}</dd>
            </div>
            <div className="kv-row">
              <dt>{t('users.lastLogin')}</dt>
              <dd>{me.lastLogin ? fmtDateTime(me.lastLogin, lang) : '—'}</dd>
            </div>
          </dl>
          <hr className="divider" />
          <div className="spread">
            <span className="label">{t('common.language')}</span>
            <LangSwitch />
          </div>
        </section>

        <section className="card card-pad">
          <h2 className="card-title inline" style={{ marginBottom: 16 }}>
            <BookOpen aria-hidden="true" width={18} height={18} />
            {t('profile.rules')}
          </h2>
          <ul className="rules-list">
            <li>{t('rules.hours', { wo: hh(wk.open), wc: hh(wk.close), so: hh(sat.open), sc: hh(sat.close) })}</li>
            <li>{t('rules.max', { n: db.rules.maxHoursPerDay })}</li>
            <li>{t('rules.window', { n: db.rules.windowDays })}</li>
            <li>{t('rules.cancel', { n: db.rules.cancelHours })}</li>
            <li>{t('rules.id')}</li>
          </ul>
        </section>
      </div>

      <section className="card card-pad profile-actions">
        <div>
          <p className="label">{t('profile.demoTitle')}</p>
          <p className="hint">{t('profile.demoText')}</p>
        </div>
        <div className="inline wrap">
          <button type="button" className="btn btn-outline" onClick={() => setConfirmReset(true)}>
            <RotateCcw aria-hidden="true" />
            {t('profile.reset')}
          </button>
          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={() => {
              logout();
              navigate('/login', { replace: true });
            }}
          >
            <LogOut aria-hidden="true" />
            {t('common.logout')}
          </button>
        </div>
      </section>

      <Modal
        open={confirmReset}
        onClose={() => setConfirmReset(false)}
        title={t('profile.resetTitle')}
        width={440}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setConfirmReset(false)} data-autofocus>
              {t('common.cancel')}
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                resetDemo();
                toast(t('profile.resetDone'));
                navigate('/login', { replace: true });
              }}
            >
              {t('profile.reset')}
            </button>
          </>
        }
      >
        <p className="muted">{t('profile.resetText')}</p>
      </Modal>
    </Page>
  );
}
