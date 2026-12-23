import {
  createContext, useCallback, useContext, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { AlertCircle, CheckCircle2, ChevronLeft, ChevronRight, Info, X } from 'lucide-react';
import type { BookingStatus, Tone, User, UserStatus } from '../lib/types';
import { useI18n, type StringKey } from '../lib/i18n';

/* ---------- media query (sync, so the first paint is already right) ---------- */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query);
      mq.addEventListener('change', cb);
      return () => mq.removeEventListener('change', cb);
    },
    () => window.matchMedia(query).matches,
  );
}

/* ---------- logo ---------- */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="logo">
      <img src="/binus-logo.png" alt="BINUS University" width={58} height={35} />
      <span className="logo-sep" aria-hidden="true" />
      <span>
        <span className="logo-name">
          Bee<span>Sport</span>
        </span>
        {!compact && <span className="logo-tag" style={{ display: 'block' }}>Sport Facility Booking</span>}
      </span>
    </span>
  );
}

/* ---------- badges ---------- */
export const statusTone: Record<BookingStatus, Tone> = {
  pending: 'warning',
  confirmed: 'success',
  completed: 'info',
  cancelled: 'danger',
};

export function Badge({ tone, children, plain }: { tone: Tone; children: ReactNode; plain?: boolean }) {
  return <span className={`badge badge-${tone}${plain ? ' badge-plain' : ''}`}>{children}</span>;
}

export function StatusBadge({ status }: { status: BookingStatus }) {
  const { t } = useI18n();
  return <Badge tone={statusTone[status]}>{t(`status.${status}` as StringKey)}</Badge>;
}

const userTone: Record<UserStatus, Tone> = { active: 'success', suspended: 'warning', inactive: 'neutral' };
export function UserStatusBadge({ status }: { status: UserStatus }) {
  const { t } = useI18n();
  return <Badge tone={userTone[status]}>{t(`ustatus.${status}` as StringKey)}</Badge>;
}

/* ---------- avatar ---------- */
export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : parts[0]?.[1] ?? '')).toUpperCase();
}

export function Avatar({ user, me, size }: { user: Pick<User, 'name' | 'role'>; me?: boolean; size?: 'sm' | 'lg' }) {
  const cls = me
    ? 'avatar-me'
    : user.role === 'admin'
      ? 'avatar-admin'
      : user.role === 'manager'
        ? 'avatar-manager'
        : '';
  return (
    <span className={`avatar ${cls} ${size ? `avatar-${size}` : ''}`} aria-hidden="true">
      {initials(user.name)}
    </span>
  );
}

export function roleLabel(user: Pick<User, 'role' | 'memberType'>, t: (k: StringKey) => string) {
  if (user.role === 'member') return t(`mtype.${user.memberType ?? 'Student'}` as StringKey);
  return t(`role.${user.role}` as StringKey);
}

/* ---------- modal: focus trap, Escape, scroll lock without layout shift ---------- */
export function Modal({
  open, onClose, title, children, footer, width, icon, labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
  icon?: ReactNode;
  labelledBy?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const { t } = useI18n();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = 'hidden'; // scrollbar-gutter: stable keeps width identical
    const node = ref.current!;
    const focusables = () =>
      Array.from(
        node.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      );
    const first = node.querySelector<HTMLElement>('[data-autofocus]') ?? focusables()[0];
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeRef.current();
      }
      if (e.key === 'Tab') {
        const f = focusables();
        if (!f.length) return;
        const a = f[0];
        const z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      html.style.overflow = prevOverflow;
      prev?.focus?.();
    };
  }, [open]);

  if (!open) return null;
  return createPortal(
    <div className="modal-root">
      <div className="modal-scrim" onClick={onClose} />
      <div
        ref={ref}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy ?? (title ? titleId : undefined)}
        style={width ? ({ '--w': `${width}px` } as React.CSSProperties) : undefined}
      >
        {title !== undefined && (
          <div className="modal-head">
            <div className="inline" style={{ gap: 12 }}>
              {icon}
              <h2 className="modal-title" id={titleId}>
                {title}
              </h2>
            </div>
            <button type="button" className="icon-btn modal-close" onClick={onClose} aria-label={t('common.close')}>
              <X />
            </button>
          </div>
        )}
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/* ---------- toasts ---------- */
type ToastItem = { id: number; text: string; tone: 'success' | 'danger' | 'info' };
const ToastCtx = createContext<(text: string, tone?: ToastItem['tone']) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const push = useCallback((text: string, tone: ToastItem['tone'] = 'success') => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x.slice(-2), { id, text, tone }]);
    window.setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 4200);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((i) => (
          <div key={i.id} className={`toast toast-${i.tone}`}>
            {i.tone === 'success' ? <CheckCircle2 /> : i.tone === 'danger' ? <AlertCircle /> : <Info />}
            <span>{i.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);

/* ---------- pagination ---------- */
export function usePaged<T>(items: T[], perPage: number, resetKey: unknown) {
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [resetKey]);
  const pages = Math.max(1, Math.ceil(items.length / perPage));
  const current = Math.min(page, pages);
  return {
    page: current,
    pages,
    setPage,
    slice: items.slice((current - 1) * perPage, current * perPage),
    from: items.length ? (current - 1) * perPage + 1 : 0,
    to: Math.min(items.length, current * perPage),
    total: items.length,
  };
}

export function Pager({ page, pages, setPage, info }: { page: number; pages: number; setPage: (n: number) => void; info: ReactNode }) {
  const { t } = useI18n();
  const nums: (number | '…')[] = [];
  for (let i = 1; i <= pages; i++) {
    if (i === 1 || i === pages || Math.abs(i - page) <= 1) nums.push(i);
    else if (nums[nums.length - 1] !== '…') nums.push('…');
  }
  return (
    <div className="pager">
      <span className="pager-info tabular">{info}</span>
      {pages > 1 && (
        <nav className="pager-btns" aria-label={t('common.pagination')}>
          <button type="button" onClick={() => setPage(page - 1)} disabled={page === 1} aria-label={t('common.prev')}>
            <ChevronLeft />
          </button>
          {nums.map((n, i) =>
            n === '…' ? (
              <button type="button" key={`e${i}`} disabled aria-hidden="true">
                …
              </button>
            ) : (
              <button type="button" key={n} onClick={() => setPage(n)} aria-current={n === page ? 'page' : undefined}>
                {n}
              </button>
            ),
          )}
          <button type="button" onClick={() => setPage(page + 1)} disabled={page === pages} aria-label={t('common.next')}>
            <ChevronRight />
          </button>
        </nav>
      )}
    </div>
  );
}

/* ---------- segmented tabs ---------- */
export function Seg<T extends string>({
  value, onChange, options, label, block,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  label: string;
  block?: boolean;
}) {
  return (
    <div className={`seg${block ? ' seg-block' : ''}`} role="tablist" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- empty state ---------- */
export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <span className="tile tile-neutral">{icon}</span>
      <p className="empty-title">{title}</p>
      {text && <p>{text}</p>}
      {action && <div style={{ marginTop: 8 }}>{action}</div>}
    </div>
  );
}

export function FieldError({ children }: { children: ReactNode }) {
  return (
    <span className="field-error" role="alert">
      <AlertCircle aria-hidden="true" />
      {children}
    </span>
  );
}
