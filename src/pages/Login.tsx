import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Info, Lock, Mail } from 'lucide-react';
import { currentUser, loginUser, useDB } from '../lib/store';
import { DEMO_PASSWORD } from '../lib/seed';
import { useI18n } from '../lib/i18n';
import { FieldError, Logo } from '../components/ui';
import { ActivityIcon } from '../components/icons';
import { BadmintonCourt } from '../components/Court';
import { LangSwitch, homeFor } from '../components/Shell';

const DEMOS = [
  { email: 'dhesaja@binus.ac.id', key: 'login.demoMember' },
  { email: 'admin.sport@binus.edu', key: 'login.demoAdmin' },
  { email: 'manager.sc@binus.edu', key: 'login.demoManager' },
] as const;

export default function Login() {
  const { t } = useI18n();
  const me = useDB(currentUser);
  const hours = useDB((db) => db.hours);
  const navigate = useNavigate();
  const loc = useLocation() as { state?: { from?: string } };
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);

  if (me) return <Navigate to={homeFor[me.role]} replace />;

  const weekday = hours[1];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!email.trim()) next.email = t('login.errEmail');
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = t('login.errEmailFormat');
    if (!password) next.password = t('login.errPassword');
    setErrors(next);
    if (next.email || next.password) return;
    setBusy(true);
    // small delay so the button state is visible, like a real sign-in
    window.setTimeout(() => {
      const res = loginUser(email, password);
      setBusy(false);
      if (!res.ok) {
        setErrors({ form: t(res.error) });
        return;
      }
      const from = loc.state?.from;
      navigate(from && from.startsWith(homeFor[res.user.role]) ? from : homeFor[res.user.role], { replace: true });
    }, 350);
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    setErrors({});
  };

  return (
    <div className="login">
      <section className="login-brand" aria-label="BeeSport">
        <div className="logo-card">
          <Logo />
        </div>
        <div className="login-pitch">
          <h1>{t('login.headline')}</h1>
          <p>{t('login.pitch')}</p>
          <ul className="login-acts">
            {(['badminton', 'basketball', 'gym'] as const).map((a) => (
              <li key={a}>
                <ActivityIcon activity={a} size={16} />
                {t(`act.${a}`)}
              </li>
            ))}
          </ul>
          <dl className="login-facts">
            <div>
              <dt>{t('login.factHall')}</dt>
              <dd>1</dd>
            </div>
            <div>
              <dt>{t('login.factActivities')}</dt>
              <dd>3</dd>
            </div>
            <div>
              <dt>{t('login.factOpen')}</dt>
              <dd className="tabular">
                {String(weekday.open).padStart(2, '0')}–{weekday.close}
              </dd>
            </div>
          </dl>
        </div>
        <BadmintonCourt className="login-court" />
        <p className="login-copy">© {new Date().getFullYear()} BINUS University · BeeSport</p>
      </section>

      <section className="login-form-side">
        <div className="login-top">
          <LangSwitch />
        </div>
        <form className="login-form" onSubmit={submit} noValidate>
          <h2>{t('login.title')}</h2>
          <p className="muted" style={{ marginTop: 6 }}>
            {t('login.sub')}
          </p>

          {errors.form && (
            <div className="alert alert-danger" role="alert" style={{ marginTop: 20 }}>
              <Info aria-hidden="true" />
              <span>{errors.form}</span>
            </div>
          )}

          <div className="field" style={{ marginTop: 24 }}>
            <label className="label" htmlFor="email">
              {t('login.email')}
            </label>
            <div className="input-icon">
              <Mail aria-hidden="true" />
              <input
                id="email"
                className="input"
                type="email"
                autoComplete="username"
                placeholder="yourname@binus.ac.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'email-err' : undefined}
              />
            </div>
            {errors.email && <span id="email-err"><FieldError>{errors.email}</FieldError></span>}
          </div>

          <div className="field">
            <label className="label" htmlFor="password">
              {t('login.password')}
            </label>
            <div className="input-icon pw">
              <Lock aria-hidden="true" />
              <input
                id="password"
                className="input"
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? 'pw-err' : undefined}
              />
              <button
                type="button"
                className="pw-toggle"
                onClick={() => setShow((s) => !s)}
                aria-label={show ? t('login.hidePw') : t('login.showPw')}
                aria-pressed={show}
              >
                {show ? <EyeOff /> : <Eye />}
              </button>
            </div>
            {errors.password && <span id="pw-err"><FieldError>{errors.password}</FieldError></span>}
          </div>

          <div className="spread" style={{ marginTop: 12 }}>
            <label className="check">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              {t('login.remember')}
            </label>
            <button type="button" className="link-btn" onClick={() => setForgot((f) => !f)} aria-expanded={forgot}>
              {t('login.forgot')}
            </button>
          </div>

          {forgot && (
            <div className="alert alert-neutral" style={{ marginTop: 12 }}>
              <Info aria-hidden="true" />
              <span>{t('login.forgotText')}</span>
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: 20 }} disabled={busy}>
            {busy ? t('login.signingIn') : t('login.signIn')}
          </button>

          <div className="login-demo" id="demo">
            <p className="label">{t('login.demoTitle')}</p>
            <p className="hint">{t('login.demoHint', { pw: DEMO_PASSWORD })}</p>
            <div className="login-demo-btns">
              {DEMOS.map((d) => (
                <button key={d.email} type="button" className="demo-btn" onClick={() => fillDemo(d.email)}>
                  <span className="demo-role">{t(d.key)}</span>
                  <span className="demo-mail">{d.email}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="alert" style={{ marginTop: 20 }}>
            <Info aria-hidden="true" />
            <span>{t('login.oneLogin')}</span>
          </div>
        </form>
      </section>
    </div>
  );
}
