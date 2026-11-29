import React, { useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { AppNotification, Lang } from '../types';
import { Icon } from './Icon';

type FilterTab = 'all' | 'unread' | 'alert' | 'system' | 'community';

function formatRelativeTime(
  notif: AppNotification,
  lang: Lang,
  nowMs: number
): string {
  if (!notif.createdAt) {
    return lang === 'en' ? notif.time_en : notif.time_es;
  }
  const created = Date.parse(notif.createdAt);
  if (Number.isNaN(created)) {
    return lang === 'en' ? notif.time_en : notif.time_es;
  }
  const diffSec = Math.max(0, Math.floor((nowMs - created) / 1000));
  if (diffSec < 60) {
    return lang === 'en' ? 'Just now' : 'Ahora mismo';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return lang === 'en' ? `${diffMin}m ago` : `Hace ${diffMin} min`;
  }
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    return lang === 'en' ? `${diffHr}h ago` : `Hace ${diffHr} h`;
  }
  const diffDays = Math.floor(diffHr / 24);
  return lang === 'en' ? `${diffDays}d ago` : `Hace ${diffDays} d`;
}

export const NotificationCenter: React.FC = () => {
  const {
    lang,
    notifications,
    alerts,
    munis,
    connectivity,
    availableUpdates,
    lastSyncLabel,
    syncOffline,
    toggleConnectivity,
    confirmAlert,
    setFocusedMuniIdx,
    navigate,
    markNotificationsRead,
    markNotificationRead,
    dismissNotification,
    restoreNotifications,
    clearNotifications,
  } = useApp();

  const [filter, setFilter] = useState<FilterTab>('all');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Live ticker so relative timestamps refresh automatically in real time
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => n.unread).length,
    [notifications]
  );

  const counts = useMemo(() => {
    let alertCount = 0;
    let systemCount = 0;
    let communityCount = 0;
    for (const n of notifications) {
      const cat = n.category || (n.targetRoute === 'alerts' ? 'alert' : 'system');
      if (cat === 'alert') alertCount += 1;
      else if (cat === 'community') communityCount += 1;
      else systemCount += 1;
    }
    return {
      all: notifications.length,
      unread: unreadCount,
      alert: alertCount,
      system: systemCount,
      community: communityCount,
    };
  }, [notifications, unreadCount]);

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      const cat = n.category || (n.targetRoute === 'alerts' ? 'alert' : 'system');
      if (filter === 'unread') return n.unread;
      if (filter === 'alert') return cat === 'alert';
      if (filter === 'system') return cat === 'system' || cat === 'sync' || cat === 'analysis';
      if (filter === 'community') return cat === 'community';
      return true;
    });
  }, [notifications, filter]);

  const getVisualMeta = (notif: AppNotification) => {
    const cat = notif.category || (notif.targetRoute === 'alerts' ? 'alert' : 'system');
    const sev = notif.severity || (cat === 'alert' ? 'caut' : 'info');

    const badgeTone =
      sev === 'crit'
        ? 'bg-danger-container text-on-danger-container border-danger/30'
        : sev === 'caut'
        ? 'bg-warning-container text-on-warning-container border-warning/30'
        : sev === 'ok'
        ? 'bg-primary-container text-on-primary-container border-primary/25'
        : 'bg-info-container text-on-info-container border-info/30';

    const iconWrapTone =
      sev === 'crit'
        ? 'bg-danger-container text-on-danger-container'
        : sev === 'caut'
        ? 'bg-warning-container text-on-warning-container'
        : sev === 'ok'
        ? 'bg-primary-container text-on-primary-container'
        : 'bg-info-container text-on-info-container';

    const iconName =
      cat === 'alert'
        ? sev === 'crit'
          ? 'warning'
          : 'pest_control'
        : cat === 'analysis'
        ? 'auto_awesome'
        : cat === 'community'
        ? 'forum'
        : cat === 'sync'
        ? 'cloud_done'
        : 'notifications_active';

    const catLabel =
      cat === 'alert'
        ? sev === 'crit'
          ? lang === 'en'
            ? 'Critical Alert'
            : 'Alerta Crítica'
          : lang === 'en'
          ? 'Field Alert'
          : 'Alerta Regional'
        : cat === 'analysis'
        ? lang === 'en'
          ? 'AI Grounded'
          : 'Análisis IA'
        : cat === 'community'
        ? lang === 'en'
          ? 'Community'
          : 'Comunidad'
        : cat === 'sync'
        ? lang === 'en'
          ? 'AgroPocket Sync'
          : 'Sincronización'
        : lang === 'en'
        ? 'System'
        : 'Sistema';

    return { badgeTone, iconWrapTone, iconName, catLabel };
  };

  const handleOpenNotification = (notif: AppNotification) => {
    markNotificationRead(notif.id);
    if (notif.targetRoute === 'alerts' && notif.municipality) {
      const mIdx = munis.findIndex(
        (m) => m.city.toLowerCase() === notif.municipality?.toLowerCase()
      );
      if (mIdx >= 0) setFocusedMuniIdx(mIdx);
    }
    navigate(notif.targetRoute);
  };

  const tabs: Array<{ id: FilterTab; labelEs: string; labelEn: string; count: number }> = [
    { id: 'all', labelEs: 'Todas', labelEn: 'All', count: counts.all },
    { id: 'unread', labelEs: 'Sin leer', labelEn: 'Unread', count: counts.unread },
    { id: 'alert', labelEs: 'Alertas', labelEn: 'Alerts', count: counts.alert },
    { id: 'system', labelEs: 'Sistema e IA', labelEn: 'System & AI', count: counts.system },
    { id: 'community', labelEs: 'Comunidad', labelEn: 'Community', count: counts.community },
  ];

  const isOffline = connectivity === 'offline';
  const isSyncing = connectivity === 'syncing';

  return (
    <section
      aria-labelledby="notification-center-heading"
      className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-lg"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md pb-gutter-md border-b border-outline-variant">
        <div className="flex items-start gap-gutter-md min-w-0">
          <div className="w-10 h-10 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
            <Icon name="notifications_active" className="text-[20px]" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="notification-center-heading"
                className="font-headline text-headline-md text-on-surface"
              >
                {lang === 'en' ? 'Notification Center' : 'Centro de Notificaciones'}
              </h2>
              <span
                className={`px-2.5 py-0.5 rounded-full font-label text-label-sm tabular-nums ${
                  unreadCount > 0
                    ? 'bg-danger-container text-on-danger-container'
                    : 'bg-surface-subtle text-on-surface-variant border border-outline-variant'
                }`}
              >
                {unreadCount}{' '}
                {lang === 'en'
                  ? unreadCount === 1
                    ? 'unread'
                    : 'unread'
                  : unreadCount === 1
                  ? 'sin leer'
                  : 'sin leer'}
              </span>
            </div>
            <p className="font-body text-body-md text-on-surface-variant mt-0.5">
              {lang === 'en'
                ? `Real-time regional alerts, AI verification updates, and AgroPocket system status • Last sync: ${lastSyncLabel}`
                : `Alertas regionales en tiempo real, análisis IA y estado del sistema AgroPocket • Última sinc.: ${lastSyncLabel}`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleConnectivity}
            className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-sm border font-label text-label-sm whitespace-nowrap transition-colors ${
              isOffline
                ? 'bg-warning-container text-on-warning-container border-warning/40 hover:opacity-90'
                : 'bg-surface-subtle text-on-surface border-outline-variant hover:bg-primary-container/50'
            }`}
            title={
              lang === 'en'
                ? 'Toggle online/offline simulation'
                : 'Alternar modo conectado / sin conexión'
            }
          >
            <Icon
              name={isOffline ? 'wifi_off' : isSyncing ? 'sync' : 'wifi'}
              className="text-[16px]"
            />
            <span>
              {isOffline
                ? lang === 'en'
                  ? 'Offline mode'
                  : 'Sin conexión'
                : isSyncing
                ? lang === 'en'
                  ? 'Syncing...'
                  : 'Sincronizando...'
                : lang === 'en'
                ? 'Live stream'
                : 'En línea'}
            </span>
          </button>

          <button
            type="button"
            onClick={syncOffline}
            disabled={isOffline || isSyncing}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-sm border border-outline-variant bg-surface text-on-surface hover:bg-surface-subtle disabled:opacity-50 font-label text-label-sm whitespace-nowrap transition-colors"
          >
            <Icon name="sync" className="text-[16px]" />
            <span>
              {availableUpdates > 0
                ? lang === 'en'
                  ? `Sync (${availableUpdates})`
                  : `Sincronizar (${availableUpdates})`
                : lang === 'en'
                ? 'Sync'
                : 'Sincronizar'}
            </span>
          </button>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markNotificationsRead}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-sm border border-outline-variant bg-surface text-primary hover:bg-primary-container/40 font-label text-label-sm whitespace-nowrap transition-colors"
            >
              <Icon name="done_all" className="text-[16px]" />
              <span>{lang === 'en' ? 'Mark all read' : 'Marcar todo leído'}</span>
            </button>
          )}

          {notifications.length > 0 && (
            <button
              type="button"
              onClick={clearNotifications}
              className="inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1.5 rounded-sm text-on-surface-variant hover:text-danger hover:bg-danger-container/30 font-label text-label-sm whitespace-nowrap transition-colors"
            >
              <Icon name="delete_sweep" className="text-[16px]" />
              <span>{lang === 'en' ? 'Clear' : 'Limpiar'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Bar */}
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="tablist"
        aria-label={lang === 'en' ? 'Filter notifications' : 'Filtrar notificaciones'}
      >
        {tabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(tab.id)}
              className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 rounded-full font-label text-label-sm whitespace-nowrap transition-colors ${
                active
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-subtle border border-outline-variant text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <span>{lang === 'en' ? tab.labelEn : tab.labelEs}</span>
              <span
                className={`font-mono text-[11px] tabular-nums px-1.5 py-0.2 rounded-full ${
                  active ? 'bg-on-primary/20 text-on-primary' : 'bg-surface text-on-surface-variant'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Real-time Feed */}
      {filteredNotifications.length === 0 ? (
        <div className="rounded-md border border-dashed border-outline-variant bg-surface-subtle/50 p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
          <Icon name="notifications_none" className="text-[28px] text-on-surface-variant" />
          <p className="font-body text-body-md text-on-surface-variant">
            {notifications.length === 0
              ? lang === 'en'
                ? 'No notifications in your feed right now.'
                : 'No hay notificaciones activas en este momento.'
              : lang === 'en'
              ? 'No notifications match this filter.'
              : 'No hay notificaciones para el filtro seleccionado.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {filter !== 'all' && notifications.length > 0 && (
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="min-h-[36px] px-3 py-1.5 rounded-sm border border-outline-variant bg-surface font-label text-label-sm text-on-surface hover:bg-surface-subtle"
              >
                {lang === 'en' ? 'Show all' : 'Ver todas'}
              </button>
            )}
            {notifications.length === 0 && (
              <button
                type="button"
                onClick={restoreNotifications}
                className="min-h-[36px] px-3 py-1.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-sm"
              >
                {lang === 'en' ? 'Restore regional updates' : 'Restaurar avisos regionales'}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
          {filteredNotifications.map((notif) => {
            const meta = getVisualMeta(notif);
            const linkedAlert = notif.alertId
              ? alerts.find((a) => a.id === notif.alertId)
              : undefined;
            const titleText =
              lang === 'en'
                ? notif.title_en || notif.text_en
                : notif.title_es || notif.text_es;
            const bodyText = lang === 'en' ? notif.text_en : notif.text_es;
            const sourceText = lang === 'en' ? notif.source_en : notif.source_es;
            const verificationText =
              lang === 'en' ? notif.verification_en : notif.verification_es;
            const relTime = formatRelativeTime(notif, lang, nowMs);

            return (
              <article
                key={notif.id}
                className={`rounded-md border p-gutter-lg flex flex-col justify-between gap-gutter-sm transition-colors ${
                  notif.unread
                    ? 'bg-surface border-primary/40 shadow-xs'
                    : 'bg-surface-subtle/40 border-outline-variant'
                }`}
              >
                <div className="flex flex-col gap-gutter-xs">
                  {/* Top Meta Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-label text-label-sm ${meta.badgeTone}`}
                      >
                        <Icon name={meta.iconName} className="text-[14px]" />
                        <span>{meta.catLabel}</span>
                      </span>
                      {notif.municipality && (
                        <span className="px-2 py-0.5 rounded-full bg-surface-subtle border border-outline-variant font-label text-label-sm text-on-surface-variant">
                          {notif.municipality}
                        </span>
                      )}
                      {notif.unread && (
                        <span className="px-2 py-0.5 rounded-full bg-primary text-on-primary font-label text-[11px]">
                          {lang === 'en' ? 'New' : 'Nueva'}
                        </span>
                      )}
                    </div>

                    <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      {relTime}
                    </span>
                  </div>

                  {/* Title & Message */}
                  <div className="flex items-start gap-2.5 pt-1">
                    <span
                      className={`w-8 h-8 rounded-sm flex items-center justify-center shrink-0 mt-0.5 ${meta.iconWrapTone}`}
                    >
                      <Icon name={meta.iconName} className="text-[17px]" />
                    </span>
                    <div className="min-w-0 flex-1">
                      {notif.title_es && (
                        <h3 className="font-headline text-label-lg text-on-surface leading-snug">
                          {titleText}
                        </h3>
                      )}
                      <p className="font-body text-body-md text-on-surface-variant mt-0.5">
                        {bodyText}
                      </p>
                    </div>
                  </div>

                  {/* Author, Source & Verification Provenance */}
                  {(notif.author || sourceText || verificationText) && (
                    <div className="mt-1 p-2.5 rounded-sm bg-surface-subtle border border-outline-variant/80 flex flex-col gap-1 font-label text-label-sm text-on-surface-variant">
                      {notif.author && (
                        <div className="flex items-center gap-1.5 text-on-surface">
                          <Icon name="person" className="text-[14px] text-primary shrink-0" />
                          <span className="font-medium">
                            {lang === 'en' ? 'Author:' : 'Autor:'}
                          </span>
                          <span className="truncate">{notif.author}</span>
                        </div>
                      )}
                      {sourceText && (
                        <div className="flex items-start gap-1.5">
                          <Icon name="source" className="text-[14px] text-info shrink-0 mt-0.5" />
                          <span>
                            <strong className="font-medium text-on-surface">
                              {lang === 'en' ? 'Source:' : 'Fuente:'}
                            </strong>{' '}
                            {sourceText}
                          </span>
                        </div>
                      )}
                      {verificationText && (
                        <div className="flex items-start gap-1.5">
                          <Icon
                            name="verified"
                            className="text-[14px] text-secondary shrink-0 mt-0.5"
                          />
                          <span>
                            <strong className="font-medium text-on-surface">
                              {lang === 'en' ? 'Verification:' : 'Verificación:'}
                            </strong>{' '}
                            {verificationText}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-variant">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleOpenNotification(notif)}
                      className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-sm bg-primary-container text-on-primary-container hover:opacity-90 font-label text-label-sm whitespace-nowrap transition-opacity"
                    >
                      <Icon name="open_in_new" className="text-[14px]" />
                      <span>{lang === 'en' ? 'Open' : 'Ver detalle'}</span>
                    </button>

                    {linkedAlert && (
                      <button
                        type="button"
                        onClick={() => confirmAlert(linkedAlert.id)}
                        className={`inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-sm border font-label text-label-sm whitespace-nowrap tabular-nums transition-colors ${
                          linkedAlert.confirmedByMe
                            ? 'bg-secondary/15 text-primary border-secondary/40'
                            : 'bg-surface border-outline-variant text-on-surface-variant hover:border-primary hover:text-on-surface'
                        }`}
                      >
                        <Icon name="thumb_up" className="text-[14px]" />
                        <span>
                          {linkedAlert.confirmedByMe
                            ? lang === 'en'
                              ? `Confirmed (${linkedAlert.confirmations})`
                              : `Confirmada (${linkedAlert.confirmations})`
                            : lang === 'en'
                            ? `Confirm (${linkedAlert.confirmations})`
                            : `Confirmar (${linkedAlert.confirmations})`}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    {notif.unread && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(notif.id)}
                        className="min-h-[32px] px-2 py-1 rounded-sm text-primary hover:bg-primary-container/40 font-label text-label-sm whitespace-nowrap"
                      >
                        {lang === 'en' ? 'Mark read' : 'Leída'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => dismissNotification(notif.id)}
                      aria-label={lang === 'en' ? 'Dismiss notification' : 'Ocultar notificación'}
                      className="w-8 h-8 flex items-center justify-center rounded-sm text-on-surface-variant hover:text-on-surface hover:bg-surface-subtle"
                    >
                      <Icon name="close" className="text-[16px]" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
