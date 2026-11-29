import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { AppRoute } from '../types';
import { Icon } from './Icon';
import { SafeImage } from './SafeImage';

interface AppShellProps {
  children: React.ReactNode;
  headerVariant?: 'dashboard' | 'title';
  pageTitle_es?: string;
  pageTitle_en?: string;
  headerAction?: React.ReactNode;
  showUserMenuInTopbar?: boolean;
  showConnectivityInTopbar?: boolean;
  showMobileBottomNav?: boolean;
}

export const AppShell: React.FC<AppShellProps> = ({
  children,
  headerVariant = 'title',
  pageTitle_es = 'Agro4Life',
  pageTitle_en = 'Agro4Life',
  headerAction,
  showUserMenuInTopbar = false,
  showConnectivityInTopbar = false,
  showMobileBottomNav = true,
}) => {
  const {
    route,
    navigate,
    lang,
    setLang,
    connectivity,
    toggleConnectivity,
    isAuthenticated,
    setAuthMode,
    logoutAccount,
    user,
    notifications,
    markNotificationsRead,
    clearNotifications,
    searchQuery,
    setSearchQuery,
    analyses,
    setActiveAnalysisId,
    diagnoses,
    posts,
    setFocusedPostId,
    pocketGuides,
    setSelectedGuideId,
    alerts,
    munis,
    setFocusedMuniIdx,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [openMenu, setOpenMenu] = useState<'notif' | 'user' | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems: Array<{ route: AppRoute; icon: string; es: string; en: string }> = [
    { route: 'dashboard', icon: 'home', es: 'Inicio', en: 'Home' },
    { route: 'diagnosis', icon: 'medical_services', es: 'Diagnóstico', en: 'Diagnosis' },
    { route: 'analysis', icon: 'document_scanner', es: 'Análisis IA', en: 'AI Analysis' },
    { route: 'community', icon: 'forum', es: 'Comunidad', en: 'Community' },
    { route: 'agropocket', icon: 'offline_pin', es: 'AgroPocket', en: 'AgroPocket' },
    { route: 'alerts', icon: 'warning', es: 'Alertas', en: 'Alerts' },
    { route: 'profile', icon: 'person', es: 'Perfil', en: 'My Profile' },
  ];

  const handleNav = (target: AppRoute) => {
    setMobileMenuOpen(false);
    setOpenMenu(null);
    setSearchOpen(false);
    navigate(target);
  };

  const unreadCount = notifications.filter((n) => n.unread).length;

  const trimmedQ = searchQuery.trim().toLowerCase();
  const searchResults: Array<{
    id: string;
    label: string;
    sub: string;
    onSelect: () => void;
  }> = trimmedQ
    ? [
        ...diagnoses
          .filter(
            (d) =>
              d.diagnosisTitle.toLowerCase().includes(trimmedQ) ||
              d.crop.toLowerCase().includes(trimmedQ) ||
              d.municipality.toLowerCase().includes(trimmedQ)
          )
          .slice(0, 2)
          .map((d) => ({
            id: `dx-${d.id}`,
            label: d.diagnosisTitle,
            sub: lang === 'en' ? 'Diagnosis' : 'Diagnóstico',
            onSelect: () => handleNav('diagnosis'),
          })),
        ...analyses
          .filter(
            (a) =>
              a.title.toLowerCase().includes(trimmedQ) ||
              a.crop.toLowerCase().includes(trimmedQ) ||
              a.municipality.toLowerCase().includes(trimmedQ)
          )
          .slice(0, 2)
          .map((a) => ({
            id: `anl-${a.id}`,
            label: a.title,
            sub: lang === 'en' ? 'AI Analysis' : 'Análisis IA',
            onSelect: () => {
              setActiveAnalysisId(a.id);
              handleNav('analysis');
            },
          })),
        ...pocketGuides
          .filter((g) =>
            (lang === 'en' ? g.title_en : g.title_es).toLowerCase().includes(trimmedQ)
          )
          .slice(0, 2)
          .map((g) => ({
            id: g.id,
            label: lang === 'en' ? g.title_en : g.title_es,
            sub: 'AgroPocket',
            onSelect: () => {
              setSelectedGuideId(g.id);
              handleNav('agropocket');
            },
          })),
        ...posts
          .filter((p) =>
            (lang === 'en' ? p.title_en : p.title_es).toLowerCase().includes(trimmedQ)
          )
          .slice(0, 2)
          .map((p) => ({
            id: p.id,
            label: lang === 'en' ? p.title_en : p.title_es,
            sub: lang === 'en' ? 'Community' : 'Comunidad',
            onSelect: () => {
              setFocusedPostId(p.id);
              handleNav('community');
            },
          })),
        ...alerts
          .filter(
            (a) =>
              (lang === 'en' ? a.title_en : a.title_es).toLowerCase().includes(trimmedQ) ||
              a.municipality.toLowerCase().includes(trimmedQ)
          )
          .slice(0, 2)
          .map((a) => ({
            id: a.id,
            label: lang === 'en' ? a.title_en : a.title_es,
            sub: a.municipality,
            onSelect: () => {
              if (a.muniIdx !== undefined) setFocusedMuniIdx(a.muniIdx);
              handleNav('alerts');
            },
          })),
        ...munis
          .map((m, idx) => ({ m, idx }))
          .filter(
            ({ m }) =>
              m.city.toLowerCase().includes(trimmedQ) ||
              m.name.toLowerCase().includes(trimmedQ)
          )
          .slice(0, 2)
          .map(({ m, idx }) => ({
            id: `muni-${idx}`,
            label: m.city,
            sub: lang === 'en' ? 'Santa Cruz Map' : 'Mapa Santa Cruz',
            onSelect: () => {
              setFocusedMuniIdx(idx);
              handleNav('alerts');
            },
          })),
      ]
    : [];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-surface-subtle text-on-surface font-body antialiased">
      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-on-surface/40 z-40 lg:hidden"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 min-h-screen bg-surface border-r border-outline-variant flex flex-col justify-between transition-all duration-surface-enter shrink-0 ${
          sidebarCollapsed ? 'lg:w-[76px] w-[256px]' : 'w-[256px]'
        } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="p-gutter-lg flex flex-col gap-gutter-xl">
          {/* Brand */}
          <div className="flex items-center justify-between gap-gutter-sm px-2">
            <button
              type="button"
              onClick={() => handleNav('landing')}
              className="flex items-center gap-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-sm text-left"
            >
              <span className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center shrink-0">
                <Icon name="eco" className="text-[20px]" />
              </span>
              {!sidebarCollapsed && (
                <div>
                  <span className="font-headline text-headline-sm text-on-surface block leading-none whitespace-nowrap">
                    Agro4Life
                  </span>
                  <span className="font-label text-label-sm text-on-surface-variant whitespace-nowrap">
                    Santa Cruz, BO
                  </span>
                </div>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden w-[44px] h-[44px] flex items-center justify-center rounded-sm text-on-surface-variant hover:bg-surface-subtle"
              aria-label={lang === 'en' ? 'Close menu' : 'Cerrar menú'}
            >
              <Icon name="close" className="text-[20px]" />
            </button>
          </div>

          {/* Primary Upload CTA */}
          <button
            type="button"
            onClick={() => handleNav('analysis')}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary transition-colors duration-state-change whitespace-nowrap"
          >
            <Icon name="upload_file" className="text-[20px] shrink-0" />
            {!sidebarCollapsed && (
              <span className="font-label text-label-lg">
                {lang === 'en' ? 'Upload document' : 'Subir documento'}
              </span>
            )}
          </button>

          {/* Navigation */}
          <nav
            aria-label={lang === 'en' ? 'Main navigation' : 'Navegación principal'}
            className="flex flex-col gap-1"
          >
            {navItems.map((item) => {
              const active = route === item.route;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => handleNav(item.route)}
                  aria-current={active ? 'page' : undefined}
                  title={sidebarCollapsed ? (lang === 'en' ? item.en : item.es) : undefined}
                  className={`flex items-center gap-3 min-h-[44px] px-3 py-2 rounded-sm font-label text-label-md transition-[background-color,color,transform] duration-state-change hover:translate-x-0.5 text-left whitespace-nowrap ${
                    active
                      ? 'bg-primary-container text-on-primary-container'
                      : 'text-on-surface-variant hover:bg-primary-container/60 hover:text-primary'
                  }`}
                >
                  <Icon name={item.icon} filled={active} className="text-[20px] shrink-0" />
                  {!sidebarCollapsed && <span>{lang === 'en' ? item.en : item.es}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer */}
        <div className="p-gutter-lg border-t border-outline-variant hidden lg:flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="w-full flex items-center gap-2 min-h-[44px] px-3 py-2 rounded-sm text-on-surface-variant hover:bg-surface-subtle font-label text-label-md transition-colors duration-state-change whitespace-nowrap"
            aria-label={lang === 'en' ? 'Collapse sidebar' : 'Contraer barra lateral'}
          >
            <Icon name="dock_to_right" className="text-[20px] shrink-0" />
            {!sidebarCollapsed && (
              <span>{lang === 'en' ? 'Collapse menu' : 'Contraer menú'}</span>
            )}
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-[68px] bg-surface border-b border-outline-variant px-gutter-lg lg:px-gutter-xl flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md flex-1 min-w-0 max-w-xl">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden w-[44px] h-[44px] flex items-center justify-center rounded-sm border border-outline-variant text-on-surface shrink-0"
              aria-label={lang === 'en' ? 'Open menu' : 'Abrir menú'}
            >
              <Icon name="menu" className="text-[20px]" />
            </button>

            {headerVariant === 'dashboard' ? (
              <div className="relative flex-1">
                <Icon
                  name="search"
                  className="text-[18px] text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setSearchOpen(true);
                  }}
                  placeholder={
                    lang === 'en'
                      ? 'Search guides, analyses, or posts...'
                      : 'Buscar guías, análisis o publicaciones...'
                  }
                  className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-md bg-surface-subtle border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant focus:bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
                {searchOpen && trimmedQ.length > 0 && (
                  <div className="absolute left-0 right-0 mt-1.5 bg-surface border border-outline-variant rounded-lg shadow-lg p-1.5 z-50">
                    {searchResults.length === 0 ? (
                      <p className="px-3 py-2 text-body-md text-on-surface-variant">
                        {lang === 'en' ? 'No matching items found.' : 'Sin coincidencias encontradas.'}
                      </p>
                    ) : (
                      searchResults.map((res) => (
                        <button
                          key={res.id}
                          type="button"
                          onMouseDown={res.onSelect}
                          className="w-full text-left px-3 py-2 rounded-sm hover:bg-surface-subtle flex items-center justify-between gap-2"
                        >
                          <span className="font-label text-label-md text-on-surface truncate">
                            {res.label}
                          </span>
                          <span className="font-label text-label-sm text-primary shrink-0">
                            {res.sub}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                )}
              </div>
            ) : (
              <h1 className="font-headline text-headline-sm text-on-surface truncate">
                {lang === 'en' ? pageTitle_en : pageTitle_es}
              </h1>
            )}
          </div>

          <div
            ref={menuContainerRef}
            className="flex items-center gap-gutter-sm sm:gap-gutter-md shrink-0"
          >
            {headerAction}

            {showConnectivityInTopbar && (
              <button
                type="button"
                onClick={toggleConnectivity}
                title={
                  lang === 'en'
                    ? 'Simulate field connection status'
                    : 'Simular estado de conexión'
                }
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-full font-label text-label-sm border transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 ${
                  connectivity === 'offline'
                    ? 'bg-warning-container text-on-warning-container border-warning/40'
                    : connectivity === 'syncing'
                    ? 'bg-info-container text-on-info-container border-info/40'
                    : 'bg-primary-container text-on-primary-container border-outline-variant'
                }`}
              >
                <Icon
                  name={
                    connectivity === 'offline'
                      ? 'wifi_off'
                      : connectivity === 'syncing'
                      ? 'sync'
                      : 'wifi'
                  }
                  className="text-[16px]"
                />
                <span>
                  {connectivity === 'offline'
                    ? lang === 'en'
                      ? 'Offline'
                      : 'Sin conexión'
                    : connectivity === 'syncing'
                    ? lang === 'en'
                      ? 'Syncing'
                      : 'Sincronizando'
                    : lang === 'en'
                    ? 'Connected'
                    : 'Conectado'}
                </span>
              </button>
            )}

            {/* Language Switcher */}
            <div
              className="inline-flex items-center rounded-sm border border-outline-variant bg-surface-subtle p-0.5 shrink-0"
              role="group"
              aria-label={lang === 'en' ? 'Language selector' : 'Selector de idioma'}
            >
              <button
                type="button"
                onClick={() => setLang('es')}
                className={`px-2.5 py-1 rounded-xs font-label text-label-sm transition-colors whitespace-nowrap ${
                  lang === 'es'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                ES
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-xs font-label text-label-sm transition-colors whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-primary text-on-primary'
                    : 'text-on-surface-variant hover:text-on-surface'
                }`}
              >
                EN
              </button>
            </div>

            {/* Notifications (Dashboard) */}
            {headerVariant === 'dashboard' && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    const next = openMenu === 'notif' ? null : 'notif';
                    setOpenMenu(next);
                    if (next === 'notif') markNotificationsRead();
                  }}
                  className="relative w-[44px] h-[44px] flex items-center justify-center rounded-sm border border-outline-variant bg-surface text-on-surface hover:bg-surface-subtle"
                  aria-label={lang === 'en' ? 'Notifications' : 'Notificaciones'}
                >
                  <Icon name="notifications" className="text-[20px]" />
                  {unreadCount > 0 && (
                    <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-danger" />
                  )}
                </button>
                {openMenu === 'notif' && (
                  <div className="absolute right-0 mt-2 w-80 bg-surface border border-outline-variant rounded-lg shadow-lg p-gutter-lg z-50">
                    <div className="flex items-center justify-between pb-gutter-sm border-b border-outline-variant mb-gutter-sm">
                      <span className="font-headline text-label-lg text-on-surface">
                        {lang === 'en' ? 'Notifications' : 'Notificaciones'}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-label text-label-sm text-primary">
                          {notifications.length} {lang === 'en' ? 'items' : 'recientes'}
                        </span>
                        {notifications.length > 0 && (
                          <button
                            type="button"
                            onClick={clearNotifications}
                            className="font-label text-label-sm text-on-surface-variant hover:text-danger"
                          >
                            {lang === 'en' ? 'Clear' : 'Limpiar'}
                          </button>
                        )}
                      </div>
                    </div>
                    <ul className="flex flex-col gap-gutter-sm text-body-md max-h-72 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <li className="py-3 text-center font-body text-body-md text-on-surface-variant">
                          {lang === 'en' ? 'No notifications.' : 'Sin notificaciones.'}
                        </li>
                      ) : (
                        notifications.map((n) => (
                          <li key={n.id}>
                            <button
                              type="button"
                              onClick={() => handleNav(n.targetRoute)}
                              className="w-full text-left p-2 rounded-sm bg-surface-subtle hover:bg-primary-container/50 transition-colors"
                            >
                              <p className="font-label text-label-md text-on-surface">
                                {lang === 'en' ? n.text_en : n.text_es}
                              </p>
                              <span className="font-label text-label-sm text-on-surface-variant">
                                {lang === 'en' ? n.time_en : n.time_es}
                              </span>
                            </button>
                          </li>
                        ))
                      )}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* User Menu */}
            {showUserMenuInTopbar && (
              <div className="relative">
                {!isAuthenticated ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('login');
                        handleNav('auth');
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-sm border border-outline-variant bg-surface hover:bg-surface-subtle font-label text-label-sm text-on-surface whitespace-nowrap"
                    >
                      {lang === 'en' ? 'Sign in' : 'Ingresar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('register');
                        handleNav('auth');
                      }}
                      className="hidden sm:inline-flex items-center min-h-[38px] px-3 py-1.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-sm whitespace-nowrap"
                    >
                      {lang === 'en' ? 'Register' : 'Registrarse'}
                    </button>
                  </div>
                ) : headerVariant === 'dashboard' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setOpenMenu(openMenu === 'user' ? null : 'user')}
                      className="flex items-center gap-2 min-h-[44px] pl-1 pr-2 rounded-sm hover:bg-surface-subtle transition-colors shrink-0 whitespace-nowrap"
                      aria-label={lang === 'en' ? 'User menu' : 'Menú de usuario'}
                    >
                      <SafeImage
                        src={user.avatarUrl}
                        alt={user.name}
                        className="w-9 h-9 rounded-full object-cover border border-outline-variant shrink-0"
                        fallbackIcon="person"
                      />
                      <span className="hidden md:inline font-label text-label-md text-on-surface">
                        {user.name}
                      </span>
                      <Icon
                        name="expand_more"
                        className="text-[18px] text-on-surface-variant hidden md:inline-block"
                      />
                    </button>
                    {openMenu === 'user' && (
                      <div className="absolute right-0 mt-2 w-56 bg-surface border border-outline-variant rounded-lg shadow-lg p-1.5 z-50">
                        <button
                          type="button"
                          onClick={() => handleNav('profile')}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-sm text-body-md text-on-surface hover:bg-surface-subtle text-left"
                        >
                          <Icon name="person" className="text-[18px] text-on-surface-variant" />
                          <span>{lang === 'en' ? 'My profile' : 'Mi perfil'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleNav('profile')}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-sm text-body-md text-on-surface hover:bg-surface-subtle text-left"
                        >
                          <Icon name="settings" className="text-[18px] text-on-surface-variant" />
                          <span>{lang === 'en' ? 'Settings' : 'Configuración'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setLang(lang === 'es' ? 'en' : 'es')}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-sm text-body-md text-on-surface hover:bg-surface-subtle text-left"
                        >
                          <Icon name="translate" className="text-[18px] text-on-surface-variant" />
                          <span>
                            {lang === 'en' ? 'Language: English' : 'Idioma: Español'}
                          </span>
                        </button>
                        <div className="my-1 border-t border-outline-variant" />
                        <button
                          type="button"
                          onClick={async () => {
                            await logoutAccount();
                            handleNav('landing');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-sm text-body-md text-danger hover:bg-danger-container text-left"
                        >
                          <Icon name="logout" className="text-[18px]" />
                          <span>{lang === 'en' ? 'Sign out' : 'Cerrar sesión'}</span>
                        </button>
                      </div>
                    )}
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleNav('profile')}
                    className="flex items-center gap-2 min-h-[44px] pl-1 pr-2 rounded-sm hover:bg-surface-subtle whitespace-nowrap"
                  >
                    <SafeImage
                      src={user.avatarUrl}
                      alt={user.name}
                      className="w-9 h-9 rounded-full object-cover border border-outline-variant shrink-0"
                      fallbackIcon="person"
                    />
                    <span className="hidden md:block font-label text-label-md text-on-surface">
                      {user.name}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <div className={showMobileBottomNav ? 'pb-20 lg:pb-0 flex-1 flex flex-col' : 'flex-1 flex flex-col'}>
          {children}
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      {showMobileBottomNav && (
        <nav
          aria-label={lang === 'en' ? 'Mobile navigation' : 'Navegación móvil'}
          className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-outline-variant grid grid-cols-6 h-16"
        >
          {[
            { route: 'dashboard' as AppRoute, icon: 'home', es: 'Inicio', en: 'Home' },
            { route: 'diagnosis' as AppRoute, icon: 'medical_services', es: 'Diagnóst.', en: 'Diag.' },
            { route: 'analysis' as AppRoute, icon: 'document_scanner', es: 'Análisis', en: 'Analysis' },
            { route: 'community' as AppRoute, icon: 'forum', es: 'Foro', en: 'Forum' },
            { route: 'agropocket' as AppRoute, icon: 'offline_pin', es: 'Pocket', en: 'Pocket' },
            { route: 'profile' as AppRoute, icon: 'person', es: 'Perfil', en: 'Profile' },
          ].map((item) => {
            const active = route === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-0.5 font-label text-[11px] ${
                  active ? 'text-primary' : 'text-on-surface-variant'
                }`}
              >
                <Icon name={item.icon} filled={active} className="text-[20px]" />
                <span>{lang === 'en' ? item.en : item.es}</span>
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
};
