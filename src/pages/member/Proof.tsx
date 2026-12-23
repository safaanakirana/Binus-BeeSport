import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { Check, Download, FileX2, Printer } from 'lucide-react';
import { detailPemesanan, displayBuktiPemesanan, useDB, userById } from '../../lib/store';
import { fmtDate, fmtDateTime, hh } from '../../lib/date';
import { useI18n } from '../../lib/i18n';
import { Page, useMe } from '../../components/Shell';
import { Empty, StatusBadge, roleLabel, useToast } from '../../components/ui';

export default function Proof() {
  const { id } = useParams();
  const { t, lang } = useI18n();
  const me = useMe();
  const toast = useToast();
  const loc = useLocation() as { state?: { fresh?: boolean } };
  const booking = useDB((db) => (id ? detailPemesanan(db, id, me.id) : undefined));
  const facility = useDB((db) => db.facility);
  const owner = useDB((db) => (booking ? userById(db, booking.userId) : undefined));
  const [qr, setQr] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!booking) return;
    QRCode.toDataURL(displayBuktiPemesanan(booking).qrPayload, {
      margin: 1,
      width: 320,
      color: { dark: '#07314a', light: '#ffffff' },
    }).then(setQr);
  }, [booking]);

  if (!booking || !owner)
    return (
      <Page title={t('proof.title')} crumbs={[{ label: t('nav.myBookings'), to: '/app/bookings' }]}>
        <div className="card">
          <Empty
            icon={<FileX2 />}
            title={t('proof.notFound')}
            text={t('proof.notFoundText')}
            action={
              <Link to="/app/bookings" className="btn btn-primary">
                {t('nav.myBookings')}
              </Link>
            }
          />
        </div>
      </Page>
    );

  const cancelled = booking.status === 'cancelled';
  const headKey = cancelled ? 'proof.headCancelled' : booking.status === 'completed' ? 'proof.headCompleted' : booking.status === 'pending' ? 'proof.headPending' : 'proof.headConfirmed';

  const download = async () => {
    setBusy(true);
    try {
      const { downloadProofPdf } = await import('../../lib/export');
      await downloadProofPdf(booking, owner, facility.name, qr, lang, {
        title: t('proof.pdfTitle'),
        bookingId: t('col.bookingId'),
        facility: t('proof.facility'),
        activity: t('col.activity'),
        activityValue: t(`act.${booking.activity}`),
        date: t('col.date'),
        time: t('col.time'),
        participants: t('book.participants'),
        bookedBy: t('proof.bookedBy'),
        status: t('col.status'),
        statusValue: t(`status.${booking.status}`),
        qrHint: t('proof.qrHint'),
        footer: t('proof.pdfFooter', { cancel: 2 }),
      });
      toast(t('proof.downloaded'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page title={t('proof.title')} crumbs={[{ label: t('nav.myBookings'), to: '/app/bookings' }, { label: booking.id }]} narrow>
      <article className={`proof card${cancelled ? ' is-cancelled' : ''}`}>
        <header className="proof-head">
          <span className="proof-check" aria-hidden="true">
            <Check />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 className="proof-title">{t(headKey)}</h2>
            <p className="proof-sub">{loc.state?.fresh ? t('proof.sentCopy') : t('proof.showAtDoor')}</p>
          </div>
          <div className="proof-id">
            <small>{t('col.bookingId')}</small>
            <strong className="tabular">{booking.id}</strong>
          </div>
        </header>

        <div className="proof-body">
          <dl className="kv proof-kv">
            <div className="kv-row">
              <dt>{t('proof.facility')}</dt>
              <dd>{facility.name}</dd>
            </div>
            <div className="kv-row">
              <dt>{t('col.activity')}</dt>
              <dd>{t(`act.${booking.activity}`)}</dd>
            </div>
            <div className="kv-row">
              <dt>{t('col.date')}</dt>
              <dd>{fmtDate(booking.date, lang, 'long')}</dd>
            </div>
            <div className="kv-row">
              <dt>{t('col.time')}</dt>
              <dd>
                {hh(booking.start)} – {hh(booking.end)} ({t(booking.end - booking.start === 1 ? 'book.hour1' : 'book.hours', { n: booking.end - booking.start })})
              </dd>
            </div>
            <div className="kv-row">
              <dt>{t('book.participants')}</dt>
              <dd>{t('book.nPeople', { n: booking.participants })}</dd>
            </div>
            {booking.notes && (
              <div className="kv-row">
                <dt>{t('book.notes')}</dt>
                <dd>{booking.notes}</dd>
              </div>
            )}
            <hr className="divider" style={{ margin: '4px 0' }} />
            <div className="kv-row">
              <dt>{t('proof.bookedBy')}</dt>
              <dd>{owner.name}</dd>
            </div>
            <div className="kv-row">
              <dt>{t('proof.memberType')}</dt>
              <dd>
                {roleLabel(owner, t)} · {owner.memberType === 'Student' ? 'NIM' : 'NIP'} {owner.idNumber}
              </dd>
            </div>
            <div className="kv-row">
              <dt>{t('proof.bookedOn')}</dt>
              <dd>{fmtDateTime(booking.createdAt, lang)}</dd>
            </div>
            <div className="kv-row">
              <dt>{t('col.status')}</dt>
              <dd>
                <StatusBadge status={booking.status} />
              </dd>
            </div>
            {cancelled && booking.cancelReason && (
              <div className="kv-row">
                <dt>{t('cancel.reason')}</dt>
                <dd>{booking.cancelReason}</dd>
              </div>
            )}
          </dl>

          <div className="proof-qr">
            <div className="proof-qr-box">
              {qr ? <img src={qr} alt={t('proof.qrAlt', { id: booking.id })} width={160} height={160} /> : <span className="qr-placeholder" />}
            </div>
            <p className="hint" style={{ textAlign: 'center' }}>
              {cancelled ? t('proof.qrVoid') : t('proof.qrHint')}
            </p>
          </div>
        </div>

        <footer className="proof-foot no-print">
          <Link to="/app" className="btn btn-outline">
            {t('proof.back')}
          </Link>
          <button type="button" className="btn btn-outline" onClick={() => window.print()}>
            <Printer aria-hidden="true" />
            {t('proof.print')}
          </button>
          <button type="button" className="btn btn-primary" onClick={download} disabled={!qr || busy}>
            <Download aria-hidden="true" />
            {busy ? t('proof.preparing') : t('proof.download')}
          </button>
        </footer>
      </article>
    </Page>
  );
}
