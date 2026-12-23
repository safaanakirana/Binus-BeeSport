import { useMemo, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Pencil, Plus, Search, UsersRound } from 'lucide-react';
import type { MemberType, Role, User, UserStatus } from '../../lib/types';
import { currentUser, emailTaken, kelolaDataUser, useDB, type UserDraft } from '../../lib/store';
import { fmtDateTime, fmtRelative } from '../../lib/date';
import { useI18n } from '../../lib/i18n';
import { Page } from '../../components/Shell';
import { Avatar, Empty, FieldError, Modal, Pager, UserStatusBadge, roleLabel, useMediaQuery, usePaged, useToast } from '../../components/ui';

type RoleFilter = 'all' | Role;
const EMPTY: UserDraft = { name: '', email: '', role: 'member', memberType: 'Student', idNumber: '', status: 'active' };

export default function Users() {
  const { t, lang } = useI18n();
  const toast = useToast();
  const db = useDB((d) => d);
  const me = currentUser(db)!;
  const [params] = useSearchParams();
  const narrow = useMediaQuery('(max-width: 900px)');
  const [role, setRole] = useState<RoleFilter>('all');
  const [q, setQ] = useState(params.get('q') ?? '');
  const [draft, setDraft] = useState<UserDraft | null>(null);
  const [errs, setErrs] = useState<Partial<Record<keyof UserDraft, string>>>({});

  const counts = useMemo(() => {
    const c = { all: db.users.length, member: 0, admin: 0, manager: 0 };
    db.users.forEach((u) => c[u.role]++);
    return c;
  }, [db.users]);

  const needle = q.trim().toLowerCase();
  const list = db.users
    .filter((u) => (role === 'all' || u.role === role) && (!needle || [u.name, u.email, u.idNumber].some((v) => v.toLowerCase().includes(needle))))
    .sort((a, b) => a.name.localeCompare(b.name));
  const paged = usePaged(list, 8, `${role}${needle}`);

  const exportCsv = async () => {
    const { downloadCsv } = await import('../../lib/export');
    downloadCsv('BeeSport-users.csv', [
      [t('users.name'), t('login.email'), t('users.idNumber'), t('users.role'), t('col.status'), t('users.lastLogin')],
      ...list.map((u) => [u.name, u.email, u.idNumber, roleLabel(u, t), t(`ustatus.${u.status}`), u.lastLogin ? fmtDateTime(u.lastLogin, lang) : '']),
    ]);
    toast(t('common.exported'));
  };

  const open = (u?: User) => {
    setErrs({});
    setDraft(u ? { id: u.id, name: u.name, email: u.email, role: u.role, memberType: u.memberType, idNumber: u.idNumber, status: u.status } : { ...EMPTY });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const next: typeof errs = {};
    if (draft.name.trim().length < 2) next.name = t('users.errName');
    if (!/^\S+@\S+\.\S+$/.test(draft.email.trim())) next.email = t('login.errEmailFormat');
    else if (emailTaken(draft.email, draft.id)) next.email = t('users.errEmailTaken');
    if (!draft.idNumber.trim()) next.idNumber = t('users.errId');
    if (draft.id === me.id && (draft.status !== 'active' || draft.role !== 'admin')) next.status = t('users.errSelf');
    setErrs(next);
    if (Object.keys(next).length) return;
    kelolaDataUser(draft);
    toast(draft.id ? t('users.saved') : t('users.added', { name: draft.name.trim() }));
    setDraft(null);
  };

  const set = <K extends keyof UserDraft>(k: K, v: UserDraft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  return (
    <Page title={t('nav.users')} crumbs={[{ label: t('nav.home'), to: '/admin' }, { label: t('nav.users') }]}>
      <div className="toolbar">
        <div className="chips" role="tablist" aria-label={t('users.role')}>
          {(['all', 'member', 'admin', 'manager'] as const).map((r) => (
            <button key={r} type="button" role="tab" className="chip" aria-selected={role === r} aria-pressed={role === r} onClick={() => setRole(r)}>
              {t(r === 'all' ? 'common.all' : (`role.${r}s` as const))} <span className="count tabular">({counts[r]})</span>
            </button>
          ))}
        </div>
        <div className="toolbar-filters">
          <div className="input-icon search-inline">
            <Search aria-hidden="true" />
            <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('search.users')} aria-label={t('search.users')} />
          </div>
          <button type="button" className="btn btn-outline" onClick={exportCsv}>
            <Download aria-hidden="true" />
            {t('common.export')}
          </button>
          <button type="button" className="btn btn-primary" onClick={() => open()}>
            <Plus aria-hidden="true" />
            {t('users.add')}
          </button>
        </div>
      </div>

      {paged.total === 0 ? (
        <div className="card">
          <Empty icon={<UsersRound />} title={t('users.none')} text={t('users.noneText')} />
        </div>
      ) : narrow ? (
        <ul className="mlist">
          {paged.slice.map((u) => (
            <li key={u.id} className="mrow">
              <div className="mrow-top">
                <div className="person">
                  <Avatar user={u} me={u.id === 'u-dhesaja'} />
                  <div style={{ minWidth: 0 }}>
                    <div className="person-name">{u.name}</div>
                    <div className="person-sub">{u.email}</div>
                  </div>
                </div>
                <button type="button" className="icon-btn" onClick={() => open(u)} aria-label={t('users.editName', { name: u.name })}>
                  <Pencil />
                </button>
              </div>
              <div className="mrow-meta">
                <span>{roleLabel(u, t)}</span>
                <span className="tabular">{u.idNumber}</span>
                <UserStatusBadge status={u.status} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>{t('users.user')}</th>
                <th>{t('users.idNumber')}</th>
                <th>{t('users.role')}</th>
                <th>{t('col.status')}</th>
                <th>{t('users.lastLogin')}</th>
                <th className="right">{t('col.action')}</th>
              </tr>
            </thead>
            <tbody>
              {paged.slice.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="person">
                      <Avatar user={u} size="sm" me={u.id === 'u-dhesaja'} />
                      <div style={{ minWidth: 0 }}>
                        <div className="person-name">{u.name}</div>
                        <div className="person-sub">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="tabular">{u.idNumber}</td>
                  <td>{u.role === 'member' ? `${t('role.member')} · ${roleLabel(u, t)}` : roleLabel(u, t)}</td>
                  <td>
                    <UserStatusBadge status={u.status} />
                  </td>
                  <td className="tabular">{u.lastLogin ? fmtRelative(u.lastLogin, lang) : '—'}</td>
                  <td>
                    <div className="actions">
                      <button type="button" className="icon-btn" onClick={() => open(u)} aria-label={t('users.editName', { name: u.name })}>
                        <Pencil />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {paged.total > 0 && (
        <Pager page={paged.page} pages={paged.pages} setPage={paged.setPage} info={t('users.showing', { from: paged.from, to: paged.to, total: paged.total })} />
      )}

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? t('users.editTitle') : t('users.addTitle')}
        width={520}
        footer={
          <>
            <button type="button" className="btn btn-outline" onClick={() => setDraft(null)}>
              {t('common.cancel')}
            </button>
            <button type="submit" form="user-form" className="btn btn-primary">
              {draft?.id ? t('common.save') : t('users.add')}
            </button>
          </>
        }
      >
        {draft && (
          <form id="user-form" onSubmit={submit} noValidate>
            <div className="field">
              <label className="label" htmlFor="u-name">{t('users.name')}</label>
              <input id="u-name" className="input" value={draft.name} onChange={(e) => set('name', e.target.value)} aria-invalid={!!errs.name} data-autofocus />
              {errs.name && <FieldError>{errs.name}</FieldError>}
            </div>
            <div className="field">
              <label className="label" htmlFor="u-email">{t('login.email')}</label>
              <input id="u-email" className="input" type="email" value={draft.email} onChange={(e) => set('email', e.target.value)} aria-invalid={!!errs.email} placeholder="name@binus.ac.id" />
              {errs.email && <FieldError>{errs.email}</FieldError>}
            </div>
            <div className="row-2" style={{ marginTop: 16 }}>
              <div className="field">
                <label className="label" htmlFor="u-role">{t('users.role')}</label>
                <select id="u-role" className="select" value={draft.role} onChange={(e) => set('role', e.target.value as Role)}>
                  <option value="member">{t('role.member')}</option>
                  <option value="admin">{t('role.admin')}</option>
                  <option value="manager">{t('role.manager')}</option>
                </select>
              </div>
              {draft.role === 'member' ? (
                <div className="field" style={{ marginTop: 0 }}>
                  <label className="label" htmlFor="u-type">{t('users.memberType')}</label>
                  <select id="u-type" className="select" value={draft.memberType ?? 'Student'} onChange={(e) => set('memberType', e.target.value as MemberType)}>
                    <option value="Student">{t('mtype.Student')}</option>
                    <option value="Lecturer">{t('mtype.Lecturer')}</option>
                    <option value="Staff">{t('mtype.Staff')}</option>
                  </select>
                </div>
              ) : (
                <div />
              )}
            </div>
            <div className="row-2" style={{ marginTop: 16 }}>
              <div className="field">
                <label className="label" htmlFor="u-id">{draft.role === 'member' && draft.memberType === 'Student' ? 'NIM' : 'NIP'}</label>
                <input id="u-id" className="input tabular" value={draft.idNumber} onChange={(e) => set('idNumber', e.target.value)} aria-invalid={!!errs.idNumber} />
                {errs.idNumber && <FieldError>{errs.idNumber}</FieldError>}
              </div>
              <div className="field" style={{ marginTop: 0 }}>
                <label className="label" htmlFor="u-status">{t('col.status')}</label>
                <select id="u-status" className="select" value={draft.status} onChange={(e) => set('status', e.target.value as UserStatus)} aria-invalid={!!errs.status}>
                  <option value="active">{t('ustatus.active')}</option>
                  <option value="suspended">{t('ustatus.suspended')}</option>
                  <option value="inactive">{t('ustatus.inactive')}</option>
                </select>
              </div>
            </div>
            {errs.status && <div style={{ marginTop: 8 }}><FieldError>{errs.status}</FieldError></div>}
            {!draft.id && <p className="hint" style={{ marginTop: 16 }}>{t('users.pwHint')}</p>}
          </form>
        )}
      </Modal>
    </Page>
  );
}
