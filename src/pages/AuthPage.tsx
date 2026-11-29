import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { Icon } from '../components/Icon';

export const AuthPage: React.FC = () => {
  const {
    lang,
    setLang,
    navigate,
    authMode,
    setAuthMode,
    isAuthenticated,
    registerAccount,
    loginAccount,
    munis,
  } = useApp();

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPass, setLoginPass] = useState('');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regMuni, setRegMuni] = useState('Montero');
  const [regCrop, setRegCrop] = useState('Soya');
  const [regAvatarFile, setRegAvatarFile] = useState<File | null>(null);
  const [regAvatarPreview, setRegAvatarPreview] = useState<string | null>(null);

  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('dashboard');
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    return () => {
      if (regAvatarPreview) {
        URL.revokeObjectURL(regAvatarPreview);
      }
    };
  }, [regAvatarPreview]);

  const handleAvatarSelect = (file: File) => {
    setAuthError(null);
    if (
      file.type.startsWith('video/') ||
      /\.(mp4|mov|webm|avi|mkv|m4v)$/i.test(file.name)
    ) {
      setAuthError(
        lang === 'en'
          ? 'Videos are not allowed as profile photos. Please choose JPG, PNG, WEBP, or GIF.'
          : 'No se permiten videos como foto de perfil. Elige una imagen JPG, PNG, WEBP o GIF.'
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAuthError(
        lang === 'en'
          ? 'Profile image must be under 5 MB.'
          : 'La foto de perfil debe pesar menos de 5 MB.'
      );
      return;
    }
    if (regAvatarPreview) {
      URL.revokeObjectURL(regAvatarPreview);
    }
    setRegAvatarFile(file);
    setRegAvatarPreview(URL.createObjectURL(file));
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setSubmitting(true);
    const res = await loginAccount(loginEmail.trim(), loginPass);
    setSubmitting(false);
    if (!res.ok) {
      setAuthError(res.error || (lang === 'en' ? 'Sign in failed.' : 'Error al iniciar sesión.'));
      return;
    }
    navigate('community');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (regPassword.length < 6) {
      setAuthError(
        lang === 'en'
          ? 'Password must be at least 6 characters long.'
          : 'La contraseña debe tener al menos 6 caracteres.'
      );
      return;
    }
    const cropLabel =
      regCrop === 'Maíz' && lang === 'en'
        ? 'Corn'
        : regCrop === 'Arroz' && lang === 'en'
        ? 'Rice'
        : regCrop === 'Ganadería' && lang === 'en'
        ? 'Livestock'
        : regCrop;

    setSubmitting(true);
    const res = await registerAccount({
      name: regName.trim(),
      email: regEmail.trim(),
      password: regPassword,
      municipality: regMuni,
      cropsText: cropLabel,
      avatarFile: regAvatarFile,
    });
    setSubmitting(false);

    if (!res.ok) {
      setAuthError(res.error || (lang === 'en' ? 'Registration failed.' : 'No se pudo crear la cuenta.'));
      return;
    }
    navigate('community');
  };

  const handleForgot = (e: React.FormEvent) => {
    e.preventDefault();
    setForgotSent(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface-subtle text-on-surface font-body antialiased">
      <header className="h-[68px] bg-surface border-b border-outline-variant px-gutter-lg lg:px-gutter-2xl flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="flex items-center gap-2.5 text-left"
        >
          <span className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center">
            <Icon name="eco" className="text-[20px]" />
          </span>
          <span className="font-headline text-headline-sm text-on-surface">Agro4Life</span>
        </button>

        <div className="inline-flex items-center rounded-sm border border-outline-variant bg-surface-subtle p-0.5">
          <button
            type="button"
            onClick={() => setLang('es')}
            className={`px-2.5 py-1 rounded-xs font-label text-label-sm ${
              lang === 'es' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
            }`}
          >
            ES
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-2.5 py-1 rounded-xs font-label text-label-sm ${
              lang === 'en' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
            }`}
          >
            EN
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-gutter-lg">
        <div className="w-full max-w-md bg-surface border border-outline-variant border-t-4 border-t-primary rounded-xl p-gutter-xl flex flex-col gap-gutter-lg shadow-sm">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <span className="px-2.5 py-0.5 rounded-full bg-info-container text-on-info-container font-label text-label-sm">
              {lang === 'en' ? 'AI Analysis' : 'Análisis IA'}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-warning-container text-on-warning-container font-label text-label-sm">
              {lang === 'en' ? 'Public Forums' : 'Foros Públicos'}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
              Offline 200 MB
            </span>
          </div>

          {/* Auth Mode Tabs */}
          <div
            className="grid grid-cols-3 gap-1 p-1 rounded-md bg-surface-subtle border border-outline-variant"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'login'}
              onClick={() => {
                setAuthMode('login');
                setAuthError(null);
              }}
              className={`py-2 rounded-xs font-label text-label-md transition-colors ${
                authMode === 'login'
                  ? 'bg-surface text-on-surface border border-outline-variant'
                  : 'text-on-surface-variant'
              }`}
            >
              {lang === 'en' ? 'Sign in' : 'Ingresar'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'register'}
              onClick={() => {
                setAuthMode('register');
                setAuthError(null);
              }}
              className={`py-2 rounded-xs font-label text-label-md transition-colors ${
                authMode === 'register'
                  ? 'bg-surface text-on-surface border border-outline-variant'
                  : 'text-on-surface-variant'
              }`}
            >
              {lang === 'en' ? 'Register' : 'Registrarse'}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMode === 'forgot'}
              onClick={() => {
                setAuthMode('forgot');
                setForgotSent(false);
                setAuthError(null);
              }}
              className={`py-2 rounded-xs font-label text-label-md transition-colors ${
                authMode === 'forgot'
                  ? 'bg-surface text-on-surface border border-outline-variant'
                  : 'text-on-surface-variant'
              }`}
            >
              {lang === 'en' ? 'Recover' : 'Recuperar'}
            </button>
          </div>

          {authError && (
            <div className="p-gutter-md rounded-md bg-danger-container text-on-danger-container font-body text-body-md flex items-start gap-2">
              <Icon name="error_outline" className="text-[18px] shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {/* Login Panel */}
          {authMode === 'login' && (
            <form onSubmit={handleLogin} className="flex flex-col gap-gutter-md">
              <div>
                <h1 className="font-headline text-headline-md text-on-surface">
                  {lang === 'en' ? 'Welcome to Agro4Life' : 'Bienvenido a Agro4Life'}
                </h1>
                <p className="font-body text-body-md text-on-surface-variant mt-1">
                  {lang === 'en'
                    ? 'Sign in to publish, comment, and interact in public agricultural forums.'
                    : 'Ingresa para publicar, comentar e interactuar en los foros públicos.'}
                </p>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Email' : 'Correo electrónico'}
                </span>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="tu.nombre@correo.com"
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Password' : 'Contraseña'}
                </span>
                <input
                  type="password"
                  required
                  value={loginPass}
                  onChange={(e) => setLoginPass(e.target.value)}
                  placeholder="••••••"
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setAuthMode('register')}
                  className="font-label text-label-sm text-primary hover:underline"
                >
                  {lang === 'en' ? 'Create new account' : '¿No tienes cuenta? Regístrate'}
                </button>
                <button
                  type="button"
                  onClick={() => setAuthMode('forgot')}
                  className="font-label text-label-sm text-on-surface-variant hover:underline"
                >
                  {lang === 'en' ? 'Forgot password?' : '¿Olvidaste tu contraseña?'}
                </button>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors disabled:opacity-60"
              >
                {submitting
                  ? lang === 'en'
                    ? 'Signing in...'
                    : 'Ingresando...'
                  : lang === 'en'
                  ? 'Sign in'
                  : 'Iniciar sesión'}
              </button>
            </form>
          )}

          {/* Register Panel */}
          {authMode === 'register' && (
            <form onSubmit={handleRegister} className="flex flex-col gap-gutter-md">
              <div>
                <h1 className="font-headline text-headline-md text-on-surface">
                  {lang === 'en' ? 'Create account' : 'Crear cuenta'}
                </h1>
                <p className="font-body text-body-md text-on-surface-variant mt-1">
                  {lang === 'en'
                    ? 'Set your profile photo and name to participate in public forums.'
                    : 'Configura tu foto de perfil y nombre para participar en los foros públicos.'}
                </p>
              </div>

              {/* Profile Photo Picker */}
              <div className="flex items-center gap-gutter-md p-gutter-md rounded-md bg-surface-subtle border border-outline-variant">
                <div className="w-16 h-16 rounded-full bg-primary-container text-on-primary-container border border-primary/30 flex items-center justify-center overflow-hidden shrink-0">
                  {regAvatarPreview ? (
                    <img
                      src={regAvatarPreview}
                      alt={regName || 'Avatar'}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Icon name="person" className="text-[28px]" />
                  )}
                </div>
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <span className="font-label text-label-md text-on-surface">
                    {lang === 'en' ? 'Profile photo' : 'Foto de perfil'}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm border border-outline-variant bg-surface hover:bg-primary-container/40 cursor-pointer font-label text-label-sm">
                      <Icon name="add_a_photo" className="text-[16px] text-primary" />
                      <span>{lang === 'en' ? 'Choose image' : 'Subir imagen'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleAvatarSelect(f);
                        }}
                      />
                    </label>
                    {regAvatarFile && (
                      <button
                        type="button"
                        onClick={() => {
                          if (regAvatarPreview) URL.revokeObjectURL(regAvatarPreview);
                          setRegAvatarFile(null);
                          setRegAvatarPreview(null);
                        }}
                        className="font-label text-label-sm text-danger hover:underline"
                      >
                        {lang === 'en' ? 'Remove' : 'Quitar'}
                      </button>
                    )}
                  </div>
                  <span className="font-label text-label-sm text-on-surface-variant">
                    {lang === 'en'
                      ? 'JPG, PNG, WEBP, GIF (max 5 MB, no videos)'
                      : 'Solo imágenes JPG, PNG, WEBP o GIF (máx. 5 MB, sin videos)'}
                  </span>
                </div>
              </div>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Full name' : 'Nombre completo'}
                </span>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Ana Flores"
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Email' : 'Correo electrónico'}
                </span>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="ana.flores@agro4life.bo"
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Password (min 6 chars)' : 'Contraseña (mínimo 6 caracteres)'}
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="••••••"
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface">
                    {lang === 'en' ? 'Municipality' : 'Municipio'}
                  </span>
                  <select
                    value={regMuni}
                    onChange={(e) => setRegMuni(e.target.value)}
                    className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    {munis.map((m) => (
                      <option key={m.city} value={m.city}>
                        {m.city}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-on-surface">
                    {lang === 'en' ? 'Main crop' : 'Cultivo principal'}
                  </span>
                  <select
                    value={regCrop}
                    onChange={(e) => setRegCrop(e.target.value)}
                    className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                  >
                    <option value="Soya">Soya</option>
                    <option value="Maíz">{lang === 'en' ? 'Corn' : 'Maíz'}</option>
                    <option value="Arroz">{lang === 'en' ? 'Rice' : 'Arroz'}</option>
                    <option value="Ganadería">
                      {lang === 'en' ? 'Livestock' : 'Ganadería'}
                    </option>
                  </select>
                </label>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors disabled:opacity-60"
              >
                {submitting
                  ? lang === 'en'
                    ? 'Creating account...'
                    : 'Creando cuenta...'
                  : lang === 'en'
                  ? 'Create account'
                  : 'Crear cuenta'}
              </button>
            </form>
          )}

          {/* Forgot Password Panel */}
          {authMode === 'forgot' && (
            <form onSubmit={handleForgot} className="flex flex-col gap-gutter-md">
              <div>
                <h1 className="font-headline text-headline-md text-on-surface">
                  {lang === 'en' ? 'Password recovery' : 'Recuperar contraseña'}
                </h1>
                <p className="font-body text-body-md text-on-surface-variant mt-1">
                  {lang === 'en'
                    ? 'Enter your email to receive recovery instructions.'
                    : 'Ingresa tu correo para recibir instrucciones de recuperación.'}
                </p>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Email' : 'Correo electrónico'}
                </span>
                <input
                  type="email"
                  required
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="tu.nombre@agro4life.bo"
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>
              <button
                type="submit"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors"
              >
                {lang === 'en' ? 'Send link' : 'Enviar enlace'}
              </button>
              {forgotSent && (
                <div className="p-gutter-md rounded-md bg-primary-container text-on-primary-container font-body text-body-md">
                  {lang === 'en'
                    ? 'If an account exists for that email, recovery instructions will be sent shortly.'
                    : 'Si existe una cuenta asociada a ese correo, enviaremos las instrucciones en los próximos minutos.'}
                </div>
              )}
            </form>
          )}
        </div>
      </main>
    </div>
  );
};
