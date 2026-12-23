import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BellOff, Check, CheckCheck, Clock, Info, TriangleAlert, X } from 'lucide-react';
import type { Notification, NotifKind, Tone } from '../../lib/types';
import { markAllRead, markRead, useDB } from '../../lib/store';
import { fmtRelative } from '../../lib/date';
import { useI18n } from '../../lib/i18n';
import { Page, homeFor, useMe } from '../../components/Shell';
import { Empty, Seg, useToast } from '../../components/ui';

const toneIcon: Record<Tone, JSX.Element> = {
  success: <Check />,
  warning: <Clock />,
  info: <Info />,
  danger: <TriangleAlert />,
  neutral: <X />,
};

export function NotifList({ items, compact }: { items: Notification[]; compact?: boolean }) {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  if (!items.length) return <Empty icon={<BellOff />} title={t('notif.empty')} text={compact ? undefined : t('notif.emptyText')} />;
  return (
    <ul className={`notifs${compact ? ' is-compact' : ''}`}>
      {items.map((n) => {
        const open = () => {
          if (!n.read) markRead(n.id);
          if (n.link) navigate(n.link);
        };
        const inner = (
          <>
            <span className={`tile${n.tone === 'info' ? '' : ` tile-${n.tone}`}${compact ? ' tile-sm' : ''}`}>{toneIcon[n.tone]}</span>
            <span className="notif-main">
              <span className="notif-title">
                {n.title[lang]}
                {!n.read && <span className="unread-dot" aria-label={t('notif.unread')} />}
              </span>
              <span className="notif-body">{n.body[lang]}</span>
            </span>
            <time className="notif-time" dateTime={n.createdAt}>
              {fmtRelative(n.createdAt, lang)}
            </time>
          </>
        );
        return (
          <li key={n.id}>
            {n.link || !n.read ? (
              <button type="button" className="notif" onClick={open}>
                {inner}
              </button>
            ) : (
              <div className="notif">{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

type Filter = 'all' | NotifKind;

export default function NotificationsPage() {
  const { t } = useI18n();
  const me = useMe();
  const toast = useToast();
  const all = useDB((db) => db.notifications.filter((n) => n.userId === me.id));
  const [filter, setFilter] = useState<Filter>('all');
  const items = filter === 'all' ? all : all.filter((n) => n.kind === filter);
  const unread = all.filter((n) => !n.read).length;

  return (
    <Page title={t('nav.notifications')} crumbs={[{ label: t('nav.home'), to: homeFor[me.role] }, { label: t('nav.notifications') }]} narrow>
      <div className="toolbar">
        <Seg<Filter>
          label={t('nav.notifications')}
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: t('notif.all') },
            { value: 'booking', label: t('notif.bookings') },
            { value: 'reminder', label: t('notif.reminders') },
            { value: 'announcement', label: t('notif.announcements') },
          ]}
        />
        <button
          type="button"
          className="link-btn"
          disabled={!unread}
          style={{ opacity: unread ? 1 : 0.5 }}
          onClick={() => {
            markAllRead(me.id);
            toast(t('notif.allRead'));
          }}
        >
          <CheckCheck aria-hidden="true" />
          {t('notif.markAll')}
        </button>
      </div>
      <section className="card card-pad-sm">
        <NotifList items={items} />
      </section>
    </Page>
  );
}
