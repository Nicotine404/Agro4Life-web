import React from 'react';
import { ASSET_URLS, useApp } from '../context/AppContext';
import { Icon } from '../components/Icon';
import { SafeImage } from '../components/SafeImage';

export const LandingPage: React.FC = () => {
  const { lang, setLang, navigate, setAuthMode } = useApp();

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="bg-surface text-on-surface font-body antialiased min-h-screen flex flex-col">
      {/* Public Navigation */}
      <header className="sticky top-0 z-30 h-[68px] bg-surface border-b border-outline-variant">
        <div className="max-w-[1440px] mx-auto h-full px-gutter-lg lg:px-gutter-2xl flex items-center justify-between gap-gutter-md">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 shrink-0 whitespace-nowrap"
          >
            <span className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center">
              <Icon name="eco" className="text-[20px]" />
            </span>
            <span className="font-headline text-headline-sm text-on-surface">Agro4Life</span>
          </a>

          <nav className="hidden md:flex items-center gap-gutter-xl font-label text-label-md text-on-surface-variant">
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="hover:text-on-surface whitespace-nowrap shrink-0"
            >
              {lang === 'en' ? 'Home' : 'Inicio'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-on-surface whitespace-nowrap shrink-0"
            >
              {lang === 'en' ? 'Features' : 'Funcionalidades'}
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('how-it-works')}
              className="hover:text-on-surface whitespace-nowrap shrink-0"
            >
              {lang === 'en' ? 'How it works' : 'Cómo funciona'}
            </button>
            <button
              type="button"
              onClick={() => navigate('community')}
              className="hover:text-on-surface whitespace-nowrap shrink-0"
            >
              {lang === 'en' ? 'Community' : 'Comunidad'}
            </button>
          </nav>

          <div className="flex items-center gap-gutter-sm sm:gap-gutter-md shrink-0">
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
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                navigate('auth');
              }}
              className="hidden sm:inline-flex items-center min-h-[44px] px-3 py-2 font-label text-label-md text-on-surface hover:text-primary whitespace-nowrap shrink-0"
            >
              {lang === 'en' ? 'Sign in' : 'Iniciar sesión'}
            </button>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors whitespace-nowrap shrink-0"
            >
              {lang === 'en' ? 'Get started' : 'Comenzar ahora'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero Section */}
        <section className="max-w-[1440px] mx-auto px-gutter-lg lg:px-gutter-2xl py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-2xl items-center">
          <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
            <span className="inline-flex items-center gap-1.5 self-start px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
              <Icon name="eco" className="text-[15px]" />
              <span>Santa Cruz, Bolivia • AgriTech</span>
            </span>
            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
              {lang === 'en'
                ? 'Intelligent agricultural knowledge, right in the field.'
                : 'Conocimiento agrícola inteligente, directamente en el campo.'}
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
              {lang === 'en'
                ? 'We connect artificial intelligence, technical knowledge, and community experience to support more informed, efficient, and sustainable agriculture in Santa Cruz.'
                : 'Conectamos inteligencia artificial, conocimiento técnico y experiencia comunitaria para impulsar una agricultura más informada, eficiente y sostenible en Santa Cruz.'}
            </p>
            <div className="flex flex-wrap items-center gap-gutter-md pt-2">
              <button
                type="button"
                onClick={() => navigate('dashboard')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg transition-colors whitespace-nowrap"
              >
                <span>{lang === 'en' ? 'Explore the platform' : 'Explorar plataforma'}</span>
                <Icon name="arrow_forward" className="text-[18px]" />
              </button>
              <button
                type="button"
                onClick={() => navigate('agropocket')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-sm border border-primary text-primary hover:bg-primary-container font-label text-label-lg transition-colors whitespace-nowrap"
              >
                {lang === 'en' ? 'Discover AgroPocket' : 'Conocer AgroPocket'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <SafeImage
              src={ASSET_URLS.heroSantaCruz}
              alt={
                lang === 'en'
                  ? 'Agricultural crop landscape in Santa Cruz, Bolivia'
                  : 'Paisaje agrícola de cultivos en Santa Cruz, Bolivia'
              }
              className="w-full h-[360px] lg:h-[440px] object-cover rounded-xl border border-outline-variant shadow-sm"
              fallbackIcon="landscape"
              fallbackLabel="Santa Cruz, Bolivia"
            />
          </div>
        </section>

        {/* Key Statistics */}
        <section className="bg-surface-subtle border-y border-outline-variant py-gutter-2xl">
          <div className="max-w-[1440px] mx-auto px-gutter-lg lg:px-gutter-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-lg">
            <div className="bg-surface border border-outline-variant border-l-4 border-l-primary rounded-lg p-gutter-xl">
              <p className="font-headline text-headline-lg text-primary tabular-nums">92%</p>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                {lang === 'en'
                  ? 'Family-farming production units in Santa Cruz (illustrative figure).'
                  : 'Unidades productivas de agricultura familiar en Santa Cruz (dato ilustrativo).'}
              </p>
            </div>
            <div className="bg-surface border border-outline-variant border-l-4 border-l-info rounded-lg p-gutter-xl">
              <p className="font-headline text-headline-lg text-on-info-container tabular-nums">3</p>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                {lang === 'en'
                  ? 'Core technology pillars of Agro4Life.'
                  : 'Pilares tecnológicos de Agro4Life.'}
              </p>
            </div>
            <div className="bg-surface border border-outline-variant border-l-4 border-l-secondary rounded-lg p-gutter-xl">
              <p className="font-headline text-headline-lg text-secondary tabular-nums">24/7</p>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                {lang === 'en'
                  ? 'Access to downloaded technical guides.'
                  : 'Acceso a fichas técnicas descargadas.'}
              </p>
            </div>
            <div className="bg-surface border border-outline-variant border-l-4 border-l-warning rounded-lg p-gutter-xl">
              <p className="font-headline text-headline-lg text-on-warning-container">Offline</p>
              <p className="font-body text-body-md text-on-surface-variant mt-1">
                {lang === 'en'
                  ? 'Access information without a connection.'
                  : 'Consulta de información sin conexión.'}
              </p>
            </div>
          </div>
        </section>

        {/* Features Section (Asymmetric Grid) */}
        <section
          id="features"
          className="max-w-[1440px] mx-auto px-gutter-lg lg:px-gutter-2xl py-section flex flex-col gap-gutter-xl"
        >
          <div className="max-w-2xl">
            <h2 className="font-headline text-headline-lg text-on-surface">
              {lang === 'en'
                ? 'Capabilities built for producers'
                : 'Capacidades diseñadas para el productor'}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-lg">
            <button
              type="button"
              onClick={() => navigate('analysis')}
              className="md:col-span-12 lg:col-span-6 bg-surface border border-outline-variant border-t-4 border-t-info hover:border-info hover:shadow-sm transition-all rounded-lg p-gutter-xl flex flex-col gap-gutter-sm text-left"
            >
              <span className="w-10 h-10 rounded-md bg-info-container text-on-info-container flex items-center justify-center">
                <Icon name="document_scanner" className="text-[22px]" />
              </span>
              <h3 className="font-headline text-headline-md text-on-surface">
                {lang === 'en' ? 'Multimodal AI Analysis' : 'Metaanálisis Multimodal IA'}
              </h3>
              <p className="font-body text-body-md text-on-surface-variant">
                {lang === 'en'
                  ? 'Analyze PDF documents, agricultural videos, and technical audio to extract findings and quick sheets.'
                  : 'Analiza documentos PDF, videos agrícolas y audios técnicos para extraer hallazgos y fichas rápidas.'}
              </p>
            </button>
            <button
              type="button"
              onClick={() => navigate('community')}
              className="md:col-span-6 lg:col-span-3 bg-surface border border-outline-variant border-t-4 border-t-warning hover:border-warning hover:shadow-sm transition-all rounded-lg p-gutter-xl flex flex-col gap-gutter-sm text-left"
            >
              <span className="w-10 h-10 rounded-md bg-warning-container text-on-warning-container flex items-center justify-center">
                <Icon name="forum" className="text-[22px]" />
              </span>
              <h3 className="font-headline text-headline-sm text-on-surface">
                {lang === 'en' ? 'Rural Community' : 'Comunidad Rural'}
              </h3>
              <p className="font-body text-body-md text-on-surface-variant">
                {lang === 'en'
                  ? 'Connect producers and agronomists across Santa Cruz to share field experiences.'
                  : 'Conecta productores y agrónomos de Santa Cruz para intercambiar experiencias de campo.'}
              </p>
            </button>
            <button
              type="button"
              onClick={() => navigate('agropocket')}
              className="md:col-span-6 lg:col-span-3 bg-surface border border-outline-variant border-t-4 border-t-primary hover:border-primary hover:shadow-sm transition-all rounded-lg p-gutter-xl flex flex-col gap-gutter-sm text-left"
            >
              <span className="w-10 h-10 rounded-md bg-primary-container text-on-primary-container flex items-center justify-center">
                <Icon name="offline_pin" className="text-[22px]" />
              </span>
              <h3 className="font-headline text-headline-sm text-on-surface">AgroPocket</h3>
              <p className="font-body text-body-md text-on-surface-variant">
                {lang === 'en'
                  ? 'Save technical guides on your device and consult them without signal in rural areas.'
                  : 'Guarda guías técnicas en tu dispositivo y consúltalas sin señal en zonas rurales.'}
              </p>
            </button>
            <article className="md:col-span-12 bg-danger-container/25 border border-danger/30 border-l-4 border-l-danger rounded-lg p-gutter-xl flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
              <div className="flex items-start gap-gutter-md">
                <span className="w-10 h-10 rounded-md bg-danger-container text-on-danger-container flex items-center justify-center shrink-0">
                  <Icon name="warning" className="text-[22px]" />
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    {lang === 'en' ? 'Community Alerts' : 'Alertas Comunitarias'}
                  </h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {lang === 'en'
                      ? 'Discover and report pest outbreaks, crop diseases, or weather risks in nearby municipalities.'
                      : 'Descubre y reporta brotes de plagas, enfermedades o riesgos climáticos en municipios cercanos.'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('alerts')}
                className="min-h-[44px] px-4 py-2 rounded-sm bg-surface border border-danger/40 text-on-danger-container hover:bg-danger-container font-label text-label-md inline-flex items-center shrink-0 transition-colors whitespace-nowrap"
              >
                {lang === 'en' ? 'View alerts' : 'Ver alertas'}
              </button>
            </article>
          </div>
        </section>

        {/* How It Works */}
        <section
          id="how-it-works"
          className="bg-surface-subtle border-t border-outline-variant py-section"
        >
          <div className="max-w-[1440px] mx-auto px-gutter-lg lg:px-gutter-2xl flex flex-col gap-gutter-xl">
            <h2 className="font-headline text-headline-lg text-on-surface">
              {lang === 'en' ? 'How it works' : 'Cómo funciona'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
              <div className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-2">
                <span className="w-8 h-8 rounded-full bg-info-container text-on-info-container font-label text-label-md flex items-center justify-center tabular-nums">
                  1
                </span>
                <h3 className="font-headline text-headline-sm text-on-surface">
                  {lang === 'en' ? '1. Upload information' : '1. Carga información'}
                </h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  {lang === 'en'
                    ? 'Upload agricultural documents, field videos, or audio notes.'
                    : 'Sube documentos agrícolas, videos de parcela o notas de audio.'}
                </p>
              </div>
              <div className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-2">
                <span className="w-8 h-8 rounded-full bg-warning-container text-on-warning-container font-label text-label-md flex items-center justify-center tabular-nums">
                  2
                </span>
                <h3 className="font-headline text-headline-sm text-on-surface">
                  {lang === 'en' ? '2. Intelligent analysis' : '2. Análisis inteligente'}
                </h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  {lang === 'en'
                    ? 'AI extracts, structures, and cites relevant technical knowledge.'
                    : 'La IA extrae, estructura y cita el conocimiento técnico relevante.'}
                </p>
              </div>
              <div className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-2">
                <span className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container font-label text-label-md flex items-center justify-center tabular-nums">
                  3
                </span>
                <h3 className="font-headline text-headline-sm text-on-surface">
                  {lang === 'en' ? '3. Apply it in the field' : '3. Aplicación en campo'}
                </h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  {lang === 'en'
                    ? 'Access actionable recommendations online or offline with AgroPocket.'
                    : 'Accede a recomendaciones accionables en línea o sin conexión con AgroPocket.'}
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-surface border-t border-outline-variant py-gutter-xl">
        <div className="max-w-[1440px] mx-auto px-gutter-lg lg:px-gutter-2xl flex flex-col md:flex-row items-center justify-between gap-gutter-md font-label text-label-md text-on-surface-variant">
          <span>
            Agro4Life • Santa Cruz, Bolivia •{' '}
            {lang === 'en' ? 'MIT License' : 'Licencia MIT'}
          </span>
          <div className="flex flex-wrap items-center gap-gutter-lg">
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="hover:text-on-surface"
            >
              {lang === 'en' ? 'Features' : 'Funcionalidades'}
            </button>
            <a
              href="https://github.com/agro4life"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-on-surface"
            >
              GitHub
            </a>
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                navigate('auth');
              }}
              className="hover:text-on-surface"
            >
              {lang === 'en' ? 'Contact' : 'Contacto'}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
