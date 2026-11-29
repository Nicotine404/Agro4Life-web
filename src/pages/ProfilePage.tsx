import React, { useEffect, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { Icon } from '../components/Icon';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';

export const ProfilePage: React.FC = () => {
  const {
    lang,
    setLang,
    navigate,
    setAuthMode,
    isAuthenticated,
    user,
    updateUser,
    uploadForumImage,
    logoutAccount,
    pocketGuides,
    analyses,
    posts,
    munis,
    storageUsedMb,
    clearOfflineCache,
    restoreSampleCache,
  } = useApp();

  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [municipality, setMunicipality] = useState(user.municipality);
  const [activity, setActivity] = useState(user.activity);
  const [cropsText, setCropsText] = useState(user.cropsText);
  const [areaHa, setAreaHa] = useState(user.areaHa);
  const [zone, setZone] = useState(user.zone);
  const [irrigationSystem, setIrrigationSystem] = useState(user.irrigationSystem);
  const [savedNotice, setSavedNotice] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [cacheNotice, setCacheNotice] = useState<string | null>(null);

  useEffect(() => {
    setName(user.name);
    setEmail(user.email);
    setMunicipality(user.municipality);
    setActivity(user.activity);
    setCropsText(user.cropsText);
    setAreaHa(user.areaHa);
    setZone(user.zone);
    setIrrigationSystem(user.irrigationSystem);
  }, [user]);

  const handleAvatarChange = async (file: File) => {
    setProfileError(null);
    if (!isAuthenticated) {
      setProfileError(
        lang === 'en'
          ? 'Sign in or register to save a custom profile photo on the backend.'
          : 'Inicia sesión o regístrate para guardar tu foto de perfil en el servidor.'
      );
      return;
    }
    setUploadingAvatar(true);
    const uploadRes = await uploadForumImage(file);
    if (!uploadRes.ok || !uploadRes.url) {
      setUploadingAvatar(false);
      setProfileError(uploadRes.error || 'No se pudo subir la imagen.');
      return;
    }
    const saveRes = await updateUser({ avatarUrl: uploadRes.url });
    setUploadingAvatar(false);
    if (!saveRes.ok) {
      setProfileError(saveRes.error || 'No se pudo actualizar la foto de perfil.');
    } else {
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    const res = await updateUser({
      name: name.trim() || user.name,
      municipality,
      activity,
      cropsText,
      areaHa,
      zone,
      irrigationSystem,
    });
    if (!res.ok) {
      setProfileError(res.error || 'No se pudieron guardar los cambios.');
      return;
    }
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  const handleClearCache = () => {
    clearOfflineCache();
    setCacheNotice(
      lang === 'en' ? 'Offline cache cleared.' : 'Caché offline vaciada correctamente.'
    );
    setTimeout(() => setCacheNotice(null), 3500);
  };

  const handleRestoreCache = () => {
    restoreSampleCache();
    setCacheNotice(
      lang === 'en'
        ? 'Base offline guides restored.'
        : 'Fichas técnicas base restauradas.'
    );
    setTimeout(() => setCacheNotice(null), 3500);
  };

  const storagePercent = Math.min(100, Math.round((storageUsedMb / 200) * 100));

  return (
    <AppShell
      pageTitle_es="Mi Perfil y Configuración"
      pageTitle_en="My Profile & Settings"
      showMobileBottomNav
    >
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-gutter-lg lg:p-gutter-xl grid grid-cols-1 xl:grid-cols-12 gap-gutter-xl items-start">
        {/* Profile Identity Card (4 cols) */}
        <section className="xl:col-span-4 bg-surface border border-outline-variant border-t-4 border-t-primary rounded-lg p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex items-center gap-gutter-md">
            <div className="relative shrink-0">
              <SafeImage
                src={user.avatarUrl}
                alt={user.name}
                className="w-16 h-16 rounded-full object-cover border-2 border-primary/30"
                fallbackIcon="person"
              />
              <label
                title={lang === 'en' ? 'Change photo (images only)' : 'Cambiar foto (solo imágenes)'}
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary text-on-primary flex items-center justify-center cursor-pointer shadow-sm hover:bg-primary-hover"
              >
                <Icon
                  name={uploadingAvatar ? 'progress_activity' : 'photo_camera'}
                  className={`text-[15px] ${uploadingAvatar ? 'animate-spin' : ''}`}
                />
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleAvatarChange(f);
                  }}
                />
              </label>
            </div>
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">{user.name}</h2>
              <p className="font-label text-label-md text-on-surface-variant">
                {lang === 'en'
                  ? `Agricultural producer • ${user.municipality}, Santa Cruz`
                  : `Productor agrícola • ${user.municipality}, Santa Cruz`}
              </p>
              <p className="font-mono text-mono-sm text-on-surface-variant mt-0.5">
                {user.email}
              </p>
            </div>
          </div>

          {!isAuthenticated ? (
            <div className="p-gutter-md rounded-md bg-warning-container/60 border border-warning/30 flex flex-col gap-2">
              <p className="font-body text-body-md text-on-warning-container">
                {lang === 'en'
                  ? 'Sign in or register your own account with profile photo to post and comment in public forums.'
                  : 'Inicia sesión o registra tu cuenta con foto de perfil para publicar y comentar en los foros públicos.'}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    navigate('auth');
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-sm bg-primary text-on-primary font-label text-label-sm"
                >
                  {lang === 'en' ? 'Register' : 'Registrarse'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    navigate('auth');
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-sm border border-outline-variant bg-surface text-on-surface font-label text-label-sm"
                >
                  {lang === 'en' ? 'Sign in' : 'Iniciar sesión'}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={async () => {
                await logoutAccount();
                navigate('auth');
              }}
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded-sm border border-outline-variant hover:bg-danger-container hover:text-on-danger-container font-label text-label-md text-on-surface-variant transition-colors"
            >
              <Icon name="logout" className="text-[18px]" />
              <span>{lang === 'en' ? 'Sign out' : 'Cerrar sesión'}</span>
            </button>
          )}

          {profileError && (
            <div className="p-gutter-md rounded-md bg-danger-container text-on-danger-container font-body text-body-md">
              {profileError}
            </div>
          )}

          <dl className="grid grid-cols-2 gap-gutter-md pt-gutter-md border-t border-outline-variant">
            <div className="p-gutter-md rounded-md bg-primary-container/35 border border-primary/20 flex flex-col gap-1">
              <span className="inline-flex self-start px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                {lang === 'en' ? 'Public' : 'Público'}
              </span>
              <dt className="font-label text-label-sm text-on-surface-variant mt-0.5">
                {lang === 'en' ? 'Posts' : 'Publicaciones'}
              </dt>
              <dd className="font-headline text-headline-md text-on-surface tabular-nums">
                {posts.length}
              </dd>
            </div>
            <div className="p-gutter-md rounded-md bg-info-container/40 border border-info/25 flex flex-col gap-1">
              <span className="inline-flex self-start px-2 py-0.5 rounded-full bg-info-container text-on-info-container font-label text-label-sm">
                {lang === 'en' ? 'Private' : 'Privado'}
              </span>
              <dt className="font-label text-label-sm text-on-surface-variant mt-0.5">
                {lang === 'en' ? 'Offline & AI' : 'Fichas y Análisis'}
              </dt>
              <dd className="font-headline text-headline-md text-on-surface tabular-nums">
                {pocketGuides.length + analyses.length}
              </dd>
            </div>
          </dl>

          <div>
            <h3 className="font-label text-label-md text-on-surface mb-2">
              {lang === 'en' ? 'Main crops' : 'Cultivos principales'}
            </h3>
            <div className="flex flex-wrap gap-2">
              {user.cropsList.map((crop, idx) => {
                const toneClass =
                  idx % 3 === 0
                    ? 'bg-primary-container text-on-primary-container'
                    : idx % 3 === 1
                    ? 'bg-warning-container text-on-warning-container'
                    : 'bg-info-container text-on-info-container';
                return (
                  <span
                    key={`${crop}-${idx}`}
                    className={`px-2.5 py-1 rounded-full font-label text-label-sm ${toneClass}`}
                  >
                    {crop}
                  </span>
                );
              })}
            </div>
          </div>
        </section>

        {/* Settings Groups (8 cols) */}
        <section id="settings" className="xl:col-span-8 flex flex-col gap-gutter-lg">
          {/* Language Setting */}
          <div className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
            <div>
              <h2 className="font-headline text-headline-sm text-on-surface">
                {lang === 'en' ? 'App language' : 'Idioma de la aplicación'}
              </h2>
              <p className="font-body text-body-md text-on-surface-variant mt-0.5">
                {lang === 'en'
                  ? 'Switch between Spanish and English immediately across the entire platform.'
                  : 'Cambia entre español e inglés en toda la plataforma de forma inmediata.'}
              </p>
            </div>
            <div className="inline-flex items-center rounded-sm border border-outline-variant bg-surface-subtle p-1 shrink-0">
              <button
                type="button"
                onClick={() => setLang('es')}
                className={`min-h-[40px] px-4 py-1.5 rounded-xs font-label text-label-md transition-colors ${
                  lang === 'es' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                }`}
              >
                Español
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`min-h-[40px] px-4 py-1.5 rounded-xs font-label text-label-md transition-colors ${
                  lang === 'en' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'
                }`}
              >
                English
              </button>
            </div>
          </div>

          {/* User Agricultural Data */}
          <form
            onSubmit={handleSaveProfile}
            className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md"
          >
            <h2 className="font-headline text-headline-sm text-on-surface">
              {lang === 'en' ? 'User details' : 'Datos del usuario'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Full name' : 'Nombre completo'}
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Email' : 'Correo electrónico'}
                </span>
                <input
                  type="email"
                  value={email}
                  readOnly={isAuthenticated}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary ${
                    isAuthenticated ? 'bg-surface-subtle text-on-surface-variant' : 'bg-surface'
                  }`}
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Location (Municipality)' : 'Ubicación (Municipio)'}
                </span>
                <select
                  value={municipality}
                  onChange={(e) => setMunicipality(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  {munis.map((m) => (
                    <option key={m.city} value={m.city}>
                      {m.city}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Main activity' : 'Actividad principal'}
                </span>
                <select
                  value={activity}
                  onChange={(e) => setActivity(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="fam_grains">
                    {lang === 'en'
                      ? 'Family farming (grains)'
                      : 'Agricultura familiar (granos)'}
                  </option>
                  <option value="cattle">
                    {lang === 'en' ? 'Beef cattle' : 'Ganadería bovina'}
                  </option>
                  <option value="mixed">
                    {lang === 'en' ? 'Mixed production' : 'Producción mixta'}
                  </option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en'
                    ? 'Crops or livestock you work with'
                    : 'Cultivos o ganado que trabajas'}
                </span>
                <input
                  type="text"
                  value={cropsText}
                  onChange={(e) => setCropsText(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Plot area (ha)' : 'Extensión de la parcela (ha)'}
                </span>
                <input
                  type="text"
                  value={areaHa}
                  onChange={(e) => setAreaHa(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Community or zone' : 'Comunidad o zona'}
                </span>
                <input
                  type="text"
                  value={zone}
                  onChange={(e) => setZone(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en'
                    ? 'Management / irrigation system'
                    : 'Sistema de manejo / riego'}
                </span>
                <select
                  value={irrigationSystem}
                  onChange={(e) => setIrrigationSystem(e.target.value)}
                  className="min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="no_till">
                    {lang === 'en' ? 'Rainfed no-till' : 'Secano con siembra directa'}
                  </option>
                  <option value="sprinkler">
                    {lang === 'en'
                      ? 'Pressurized / sprinkler irrigation'
                      : 'Riego tecnificado / aspersión'}
                  </option>
                  <option value="grazing">
                    {lang === 'en' ? 'Rotational grazing' : 'Pastoreo rotacional'}
                  </option>
                </select>
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              {savedNotice && (
                <span className="font-label text-label-sm text-primary">
                  {lang === 'en'
                    ? 'Profile details saved.'
                    : 'Datos guardados en el perfil.'}
                </span>
              )}
              <button
                type="submit"
                className="ml-auto min-h-[44px] px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors"
              >
                {lang === 'en' ? 'Save details' : 'Guardar datos'}
              </button>
            </div>
          </form>

          {/* Notifications & Offline Storage */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
            <div className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md">
              <h2 className="font-headline text-headline-sm text-on-surface">
                {lang === 'en' ? 'Notifications' : 'Notificaciones'}
              </h2>
              <label className="flex items-center justify-between gap-2 min-h-[40px] cursor-pointer">
                <span className="font-body text-body-md">
                  {lang === 'en' ? 'Regional alerts' : 'Alertas regionales'}
                </span>
                <input
                  type="checkbox"
                  checked={user.notifications.regionalAlerts}
                  onChange={(e) =>
                    updateUser({
                      notifications: {
                        ...user.notifications,
                        regionalAlerts: e.target.checked,
                      },
                    })
                  }
                  className="w-5 h-5 rounded-xs text-primary focus:ring-primary"
                />
              </label>
              <label className="flex items-center justify-between gap-2 min-h-[40px] cursor-pointer">
                <span className="font-body text-body-md">
                  {lang === 'en' ? 'Community replies' : 'Respuestas en comunidad'}
                </span>
                <input
                  type="checkbox"
                  checked={user.notifications.communityReplies}
                  onChange={(e) =>
                    updateUser({
                      notifications: {
                        ...user.notifications,
                        communityReplies: e.target.checked,
                      },
                    })
                  }
                  className="w-5 h-5 rounded-xs text-primary focus:ring-primary"
                />
              </label>
              <label className="flex items-center justify-between gap-2 min-h-[40px] cursor-pointer">
                <span className="font-body text-body-md">
                  {lang === 'en' ? 'New technical guides' : 'Nuevas guías técnicas'}
                </span>
                <input
                  type="checkbox"
                  checked={user.notifications.technicalGuides}
                  onChange={(e) =>
                    updateUser({
                      notifications: {
                        ...user.notifications,
                        technicalGuides: e.target.checked,
                      },
                    })
                  }
                  className="w-5 h-5 rounded-xs text-primary focus:ring-primary"
                />
              </label>
            </div>

            <div className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-md">
              <div className="flex flex-col gap-2">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  {lang === 'en' ? 'Offline storage' : 'Almacenamiento offline'}
                </h2>
                <p className="font-body text-body-md text-on-surface-variant tabular-nums">
                  {lang === 'en'
                    ? `${storageUsedMb} MB of 200 MB used in AgroPocket for offline field access.`
                    : `${storageUsedMb} MB de 200 MB utilizados en AgroPocket para acceso sin conexión.`}
                </p>
                <div className="w-full h-2.5 rounded-full bg-outline-variant overflow-hidden">
                  <div
                    className="h-full bg-primary transition-all duration-300"
                    style={{ width: `${storagePercent}%` }}
                  />
                </div>
                {cacheNotice && (
                  <p className="font-label text-label-sm text-primary">{cacheNotice}</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleClearCache}
                  className="min-h-[44px] px-4 py-2 rounded-sm border border-danger/40 bg-danger-container/50 text-on-danger-container hover:bg-danger-container font-label text-label-md transition-colors"
                >
                  {lang === 'en' ? 'Clear offline cache' : 'Limpiar caché offline'}
                </button>
                {pocketGuides.length === 0 && (
                  <button
                    type="button"
                    onClick={handleRestoreCache}
                    className="min-h-[44px] px-4 py-2 rounded-sm border border-primary/40 bg-primary-container/50 text-on-primary-container hover:bg-primary-container font-label text-label-md transition-colors"
                  >
                    {lang === 'en' ? 'Restore base guides' : 'Restaurar fichas base'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
    </AppShell>
  );
};
