import React, { useEffect, useState } from 'react';
import { AppShell } from '../components/AppShell';
import { Icon } from '../components/Icon';
import { SafeImage } from '../components/SafeImage';
import { useApp } from '../context/AppContext';
import { CommunityPost, CommunityReply } from '../types';

const CATEGORY_META: Array<{
  id: 'all' | CommunityPost['category'];
  slug: string;
  es: string;
  en: string;
}> = [
  { id: 'all', slug: 'f/todos', es: 'Todas las discusiones', en: 'All discussions' },
  { id: 'soya', slug: 'f/soya', es: 'Soya', en: 'Soybean' },
  { id: 'maiz', slug: 'f/maiz', es: 'Maíz', en: 'Corn' },
  { id: 'cana', slug: 'f/cana', es: 'Caña de azúcar', en: 'Sugarcane' },
  { id: 'ganaderia', slug: 'f/ganaderia', es: 'Ganadería', en: 'Livestock' },
  { id: 'arroz', slug: 'f/arroz', es: 'Arroz', en: 'Rice' },
  { id: 'suelos', slug: 'f/suelos', es: 'Suelos y fertilización', en: 'Soils and fertilization' },
  { id: 'plagas', slug: 'f/plagas', es: 'Plagas y enfermedades', en: 'Pests and diseases' },
];

function catBadgeStyle(cat: CommunityPost['category']): string {
  switch (cat) {
    case 'maiz':
      return 'bg-warning-container text-on-warning-container';
    case 'arroz':
    case 'suelos':
      return 'bg-info-container text-on-info-container';
    case 'plagas':
      return 'bg-danger-container text-on-danger-container';
    default:
      return 'bg-primary-container text-on-primary-container';
  }
}

export const CommunityPage: React.FC = () => {
  const {
    lang,
    navigate,
    setAuthMode,
    connectivity,
    isAuthenticated,
    user,
    posts,
    alerts,
    analyses,
    setActiveAnalysisId,
    toggleUpvote,
    toggleCommentLike,
    sharePost,
    toggleSavePost,
    addPost,
    deletePost,
    addReply,
    uploadForumImage,
    focusedPostId,
    setFocusedPostId,
    addCustomPocketGuide,
  } = useApp();

  const [activeCat, setActiveCat] = useState<'all' | CommunityPost['category']>('all');
  const [sortBy, setSortBy] = useState<'hot' | 'new' | 'top'>('hot');
  const [filterText, setFilterText] = useState('');
  const [searchAllForums, setSearchAllForums] = useState(true);
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newCategory, setNewCategory] = useState<CommunityPost['category']>('soya');
  const [newImageUrl, setNewImageUrl] = useState<string | undefined>(undefined);
  const [imageUploading, setImageUploading] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [publishingPost, setPublishingPost] = useState(false);
  const [attachedAnalysisId, setAttachedAnalysisId] = useState<string>('');
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [activeSubReplyKey, setActiveSubReplyKey] = useState<string | null>(null);
  const [subReplyDraft, setSubReplyDraft] = useState('');
  const [actionNotice, setActionNotice] = useState<Record<string, string>>({});
  const [summarizingId, setSummarizingId] = useState<string | null>(null);
  const [summaryFeedback, setSummaryFeedback] = useState<Record<string, string>>({});

  useEffect(() => {
    if (focusedPostId) {
      setActiveCat('all');
      setExpandedPostId(focusedPostId);
      setFocusedPostId(null);
    }
  }, [focusedPostId, setFocusedPostId]);

  const trimmed = filterText.trim().toLowerCase();

  const doesPostMatchQuery = (p: CommunityPost, query: string): { matched: boolean; viaComment: boolean } => {
    if (!query) return { matched: true, viaComment: false };
    const title = (lang === 'en' ? p.title_en : p.title_es).toLowerCase();
    const body = (lang === 'en' ? p.body_en : p.body_es).toLowerCase();
    const catMeta = CATEGORY_META.find((c) => c.id === p.category);
    const catText = catMeta
      ? `${catMeta.es} ${catMeta.en} ${catMeta.slug}`.toLowerCase()
      : p.category.toLowerCase();
    const attached = (p.attachedAnalysisTitle || p.attachedAnalysisId || '').toLowerCase();

    const directMatch =
      title.includes(query) ||
      body.includes(query) ||
      p.municipality.toLowerCase().includes(query) ||
      p.author.toLowerCase().includes(query) ||
      catText.includes(query) ||
      attached.includes(query);

    if (directMatch) return { matched: true, viaComment: false };

    const commentMatch = p.replies.some((r) => {
      const rText = (lang === 'en' ? r.text_en : r.text_es).toLowerCase();
      return rText.includes(query) || r.author.toLowerCase().includes(query);
    });

    return { matched: commentMatch, viaComment: commentMatch };
  };

  const matchingTopics = trimmed
    ? CATEGORY_META.filter(
        (c) =>
          c.id !== 'all' &&
          (c.es.toLowerCase().includes(trimmed) ||
            c.en.toLowerCase().includes(trimmed) ||
            c.slug.toLowerCase().includes(trimmed))
      )
    : [];

  const globalMatchMeta = new Map<string, { viaComment: boolean }>();
  const filteredPosts = posts
    .filter((p) => {
      const ignoreCatForGlobal = trimmed.length > 0 && searchAllForums;
      const matchesCat = ignoreCatForGlobal || activeCat === 'all' || p.category === activeCat;
      if (!matchesCat) return false;
      const res = doesPostMatchQuery(p, trimmed);
      if (res.matched) {
        globalMatchMeta.set(p.id, { viaComment: res.viaComment });
      }
      return res.matched;
    })
    .slice()
    .sort((a, b) => {
      if (sortBy === 'top') {
        return b.upvotes - a.upvotes;
      }
      if (sortBy === 'new') {
        const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return tb - ta;
      }
      // 'hot': combine likes, comments, shares
      const scoreA = a.upvotes + a.replies.length * 2 + (a.shares || 0) * 2;
      const scoreB = b.upvotes + b.replies.length * 2 + (b.shares || 0) * 2;
      return scoreB - scoreA;
    });

  const handleOpenPostComposer = () => {
    setPostError(null);
    if (!isAuthenticated) {
      setAuthMode('register');
      navigate('auth');
      return;
    }
    setPostModalOpen(true);
  };

  const handleImagePick = async (file: File) => {
    setPostError(null);
    setImageUploading(true);
    const res = await uploadForumImage(file);
    setImageUploading(false);
    if (!res.ok || !res.url) {
      setPostError(
        res.error ||
          (lang === 'en'
            ? 'Could not upload image. Only JPG, PNG, WEBP, or GIF images are allowed (no videos).'
            : 'No se pudo subir la imagen. Solo se permiten imágenes JPG, PNG, WEBP o GIF (sin videos).')
      );
      return;
    }
    setNewImageUrl(res.url);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setPostError(null);
    if (!newTitle.trim() || !newBody.trim()) return;
    const attached = analyses.find((a) => a.id === attachedAnalysisId);
    setPublishingPost(true);
    const res = await addPost({
      category: newCategory,
      title: newTitle.trim(),
      body: newBody.trim(),
      imageUrl: newImageUrl,
      attachedAnalysisId: attached?.id,
      attachedAnalysisTitle: attached?.title,
    });
    setPublishingPost(false);

    if (!res.ok) {
      setPostError(res.error || 'No se pudo publicar.');
      return;
    }

    setNewTitle('');
    setNewBody('');
    setNewImageUrl(undefined);
    setAttachedAnalysisId('');
    setPostModalOpen(false);
  };

  const handleLikePost = async (postId: string) => {
    const res = await toggleUpvote(postId);
    if (!res.ok && res.error) {
      setActionNotice((prev) => ({ ...prev, [postId]: res.error! }));
    }
  };

  const handleSharePost = async (post: CommunityPost) => {
    const res = await sharePost(post.id);
    if (!res.ok || !res.shareUrl) {
      setActionNotice((prev) => ({
        ...prev,
        [post.id]: res.error || (lang === 'en' ? 'Could not share post.' : 'No se pudo compartir.'),
      }));
      return;
    }
    const title = lang === 'en' ? post.title_en : post.title_es;
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: `${title} — Agro4Life`,
          url: res.shareUrl,
        });
      } catch {
        // user cancelled native share; fallback copy below
      }
    }
    try {
      await navigator.clipboard.writeText(res.shareUrl);
      setActionNotice((prev) => ({
        ...prev,
        [post.id]:
          lang === 'en'
            ? 'Public forum link copied to clipboard!'
            : '¡Enlace público del foro copiado!',
      }));
    } catch {
      setActionNotice((prev) => ({
        ...prev,
        [post.id]: res.shareUrl!,
      }));
    }
    setTimeout(() => {
      setActionNotice((prev) => {
        const copy = { ...prev };
        delete copy[post.id];
        return copy;
      });
    }, 3500);
  };

  const handleReplySubmit = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    const txt = (replyDrafts[postId] || '').trim();
    if (!txt) return;
    const res = await addReply(postId, txt, null);
    if (!res.ok) {
      setActionNotice((prev) => ({
        ...prev,
        [postId]: res.error || 'No se pudo publicar el comentario.',
      }));
      return;
    }
    setReplyDrafts((prev) => ({ ...prev, [postId]: '' }));
    setExpandedPostId(postId);
  };

  const handleSubReplySubmit = async (
    e: React.FormEvent,
    postId: string,
    parentCommentId: string
  ) => {
    e.preventDefault();
    const txt = subReplyDraft.trim();
    if (!txt) return;
    const res = await addReply(postId, txt, parentCommentId);
    if (!res.ok) {
      setActionNotice((prev) => ({
        ...prev,
        [postId]: res.error || 'No se pudo responder al comentario.',
      }));
      return;
    }
    setSubReplyDraft('');
    setActiveSubReplyKey(null);
  };

  const handleLikeComment = async (postId: string, commentId: string) => {
    const res = await toggleCommentLike(postId, commentId);
    if (!res.ok && res.error) {
      setActionNotice((prev) => ({ ...prev, [postId]: res.error! }));
    }
  };

  const handleSummarizeToPocket = async (post: CommunityPost) => {
    if (connectivity === 'offline') {
      setSummaryFeedback((prev) => ({
        ...prev,
        [post.id]:
          lang === 'en'
            ? 'Connect to summarize with AI.'
            : 'Conéctate para resumir con la IA.',
      }));
      return;
    }
    setSummarizingId(post.id);
    setSummaryFeedback((prev) => ({ ...prev, [post.id]: '' }));
    try {
      const resp = await fetch('/api/community/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ post, lang }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Error');
      addCustomPocketGuide({
        categoryLabel_es: 'IA Comunidad',
        categoryLabel_en: 'AI Community',
        tone: 'info',
        title_es: data.title,
        title_en: data.title,
        updated_es: 'Resumido hoy',
        updated_en: 'Summarized today',
        sizeMb: 0.7,
        syncStatus: 'ready',
        content_es: data.summary,
        content_en: data.summary,
        sections: [
          {
            heading_es: data.keyPracticeHeading,
            heading_en: data.keyPracticeHeading,
            body_es: data.keyPracticeBody,
            body_en: data.keyPracticeBody,
          },
          {
            heading_es: data.precautionHeading,
            heading_en: data.precautionHeading,
            body_es: data.precautionBody,
            body_en: data.precautionBody,
          },
        ],
      });
      setSummaryFeedback((prev) => ({
        ...prev,
        [post.id]:
          lang === 'en'
            ? 'AI card saved to AgroPocket!'
            : '¡Ficha IA guardada en AgroPocket!',
      }));
    } catch (err: unknown) {
      setSummaryFeedback((prev) => ({
        ...prev,
        [post.id]: err instanceof Error ? err.message : 'Error',
      }));
    } finally {
      setSummarizingId(null);
    }
  };

  const renderCommentTree = (
    post: CommunityPost,
    parentId: string | null,
    depth: number
  ): React.ReactNode => {
    const children = post.replies.filter((r) => (r.parentId ?? null) === parentId);
    if (children.length === 0) return null;

    return (
      <div
        className={`flex flex-col gap-2 ${
          depth > 0 ? 'ml-4 pl-3 border-l-2 border-outline-variant mt-1.5' : ''
        }`}
      >
        {children.map((reply: CommunityReply) => {
          const replyKey = `${post.id}:${reply.id}`;
          const isReplyingHere = activeSubReplyKey === replyKey;
          return (
            <div
              key={reply.id}
              className={`p-gutter-md rounded-md flex flex-col gap-1.5 ${
                reply.isExpert
                  ? 'bg-primary-container/35 border border-secondary/30'
                  : 'bg-surface-subtle border border-outline-variant'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {reply.avatarUrl ? (
                    <SafeImage
                      src={reply.avatarUrl}
                      alt={reply.author}
                      className="w-6 h-6 rounded-full object-cover border border-secondary/40 shrink-0"
                      fallbackIcon="person"
                    />
                  ) : (
                    <span className="w-6 h-6 rounded-full bg-surface border border-outline-variant text-on-surface flex items-center justify-center font-label text-label-sm">
                      {reply.initials || reply.author[0]}
                    </span>
                  )}
                  <span className="font-label text-label-md text-on-surface">
                    {reply.author}
                  </span>
                  <span className="font-label text-label-sm text-on-surface-variant">
                    • {lang === 'en' ? reply.date_en : reply.date_es}
                  </span>
                </div>
                {reply.isExpert && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">
                    <Icon name="verified" className="text-[14px]" />
                    <span>
                      {lang === 'en' ? 'Reviewed by agronomist' : 'Validado por agrónomo'}
                    </span>
                  </span>
                )}
              </div>

              <p className="font-body text-body-md text-on-surface whitespace-pre-line">
                {lang === 'en' ? reply.text_en : reply.text_es}
              </p>

              <div className="flex items-center gap-3 pt-0.5">
                <button
                  type="button"
                  onClick={() => void handleLikeComment(post.id, reply.id)}
                  className={`inline-flex items-center gap-1 font-label text-label-sm rounded-xs px-1.5 py-0.5 hover:bg-primary-container/50 ${
                    reply.upvotedByMe ? 'text-primary font-semibold' : 'text-on-surface-variant'
                  }`}
                >
                  <Icon
                    name="thumb_up"
                    filled={Boolean(reply.upvotedByMe)}
                    className="text-[14px]"
                  />
                  <span className="tabular-nums">{reply.upvotes ?? 0}</span>
                </button>
                {depth < 3 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (!isAuthenticated) {
                        setActionNotice((prev) => ({
                          ...prev,
                          [post.id]:
                            lang === 'en'
                              ? 'Sign in or register to reply in this thread.'
                              : 'Inicia sesión o regístrate para responder en este hilo.',
                        }));
                        return;
                      }
                      setActiveSubReplyKey(isReplyingHere ? null : replyKey);
                      setSubReplyDraft('');
                    }}
                    className="inline-flex items-center gap-1 font-label text-label-sm text-on-surface-variant hover:text-primary"
                  >
                    <Icon name="reply" className="text-[15px]" />
                    <span>{lang === 'en' ? 'Reply' : 'Responder'}</span>
                  </button>
                )}
              </div>

              {isReplyingHere && (
                <form
                  onSubmit={(e) => void handleSubReplySubmit(e, post.id, reply.id)}
                  className="flex items-center gap-2 pt-1"
                >
                  <input
                    type="text"
                    autoFocus
                    value={subReplyDraft}
                    onChange={(e) => setSubReplyDraft(e.target.value)}
                    placeholder={
                      lang === 'en'
                        ? `Reply to ${reply.author}...`
                        : `Responder a ${reply.author}...`
                    }
                    className="flex-1 min-h-[36px] px-3 py-1 rounded-md border border-outline-variant bg-surface text-body-md focus:border-primary focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="min-h-[36px] px-3 rounded-sm bg-primary text-on-primary font-label text-label-sm"
                  >
                    {lang === 'en' ? 'Reply' : 'Enviar'}
                  </button>
                </form>
              )}

              {renderCommentTree(post, reply.id, depth + 1)}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <AppShell
      pageTitle_es="Foro Público — Comunidad Rural"
      pageTitle_en="Public Forum — Rural Community"
      showUserMenuInTopbar
      showMobileBottomNav
      headerAction={
        <button
          type="button"
          onClick={handleOpenPostComposer}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md whitespace-nowrap shrink-0"
        >
          <Icon name="add" className="text-[18px]" />
          <span>{lang === 'en' ? 'Create post' : 'Crear publicación'}</span>
        </button>
      }
    >
      {/* Global Forum Search Header + 3-Column Reddit-style Community Layout */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto p-gutter-lg lg:p-gutter-xl flex flex-col gap-gutter-xl">
        {/* Global Public Forums Search Bar */}
        <section
          aria-label={lang === 'en' ? 'Global forum search' : 'Búsqueda global en foros'}
          className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-sm"
        >
          <div className="flex flex-col md:flex-row md:items-center gap-2.5">
            <div className="relative flex-1">
              <Icon
                name="search"
                className="text-[20px] text-primary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              />
              <input
                type="search"
                value={filterText}
                onFocus={() => setSearchDropdownOpen(true)}
                onBlur={() => setTimeout(() => setSearchDropdownOpen(false), 180)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setFilterText('');
                    setSearchDropdownOpen(false);
                  }
                }}
                onChange={(e) => {
                  setFilterText(e.target.value);
                  setSearchDropdownOpen(true);
                }}
                placeholder={
                  lang === 'en'
                    ? 'Search topics, posts, comments, authors, or keywords across all public forums...'
                    : 'Buscar temas, publicaciones, comentarios, autores o palabras clave en todos los foros públicos...'
                }
                aria-label={
                  lang === 'en'
                    ? 'Search across public forums'
                    : 'Buscar en todos los foros públicos'
                }
                className="w-full min-h-[46px] pl-11 pr-24 py-2 rounded-md bg-surface-subtle border border-outline-variant text-body-md text-on-surface placeholder:text-on-surface-variant focus:bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />

              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                {trimmed.length > 0 && (
                  <>
                    <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm tabular-nums">
                      {filteredPosts.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setFilterText('');
                        setSearchDropdownOpen(false);
                      }}
                      className="w-7 h-7 rounded-full hover:bg-surface-subtle flex items-center justify-center text-on-surface-variant hover:text-on-surface"
                      aria-label={lang === 'en' ? 'Clear search' : 'Limpiar búsqueda'}
                    >
                      <Icon name="close" className="text-[16px]" />
                    </button>
                  </>
                )}
              </div>

              {/* Instant Cross-Forum Suggestions Dropdown */}
              {searchDropdownOpen && trimmed.length > 0 && (
                <div className="absolute left-0 right-0 mt-1.5 bg-surface border border-outline-variant rounded-lg shadow-lg p-2 z-40 max-h-80 overflow-y-auto flex flex-col gap-2">
                  {matchingTopics.length > 0 && (
                    <div className="flex flex-col gap-1">
                      <span className="px-2 font-label text-label-sm text-on-surface-variant">
                        {lang === 'en' ? 'Forum channels' : 'Canales del foro'}
                      </span>
                      <div className="flex flex-wrap gap-1.5 px-2">
                        {matchingTopics.map((topic) => (
                          <button
                            key={topic.id}
                            type="button"
                            onMouseDown={() => {
                              setActiveCat(topic.id);
                              setFilterText('');
                              setSearchDropdownOpen(false);
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm hover:opacity-90"
                          >
                            <Icon name="tag" className="text-[14px]" />
                            <span>
                              {topic.slug} • {lang === 'en' ? topic.en : topic.es}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col gap-1">
                    <span className="px-2 font-label text-label-sm text-on-surface-variant">
                      {lang === 'en'
                        ? `Matching posts & threads (${filteredPosts.length})`
                        : `Publicaciones e hilos coincidentes (${filteredPosts.length})`}
                    </span>
                    {filteredPosts.length === 0 ? (
                      <p className="px-2 py-2 font-body text-body-sm text-on-surface-variant">
                        {lang === 'en'
                          ? 'No posts or comments matched your keywords.'
                          : 'Ninguna publicación o comentario coincidió con tu búsqueda.'}
                      </p>
                    ) : (
                      filteredPosts.slice(0, 5).map((match) => {
                        const cat = CATEGORY_META.find((c) => c.id === match.category);
                        const viaComment = globalMatchMeta.get(match.id)?.viaComment;
                        return (
                          <button
                            key={match.id}
                            type="button"
                            onMouseDown={() => {
                              setActiveCat('all');
                              setExpandedPostId(match.id);
                              setFocusedPostId(match.id);
                              setSearchDropdownOpen(false);
                            }}
                            className="w-full text-left px-2.5 py-2 rounded-sm hover:bg-surface-subtle flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <p className="font-label text-label-md text-on-surface truncate">
                                {lang === 'en' ? match.title_en : match.title_es}
                              </p>
                              <p className="font-body text-body-sm text-on-surface-variant truncate">
                                {match.author} • {match.municipality}
                                {viaComment
                                  ? lang === 'en'
                                    ? ' • Matched in comments'
                                    : ' • Coincidencia en comentarios'
                                  : ''}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded-full bg-surface-subtle border border-outline-variant font-label text-label-sm text-primary shrink-0">
                              {cat?.slug || match.category}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            {activeCat !== 'all' && (
              <button
                type="button"
                onClick={() => setSearchAllForums((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 min-h-[46px] px-3.5 py-2 rounded-md border font-label text-label-sm whitespace-nowrap shrink-0 transition-colors ${
                  searchAllForums
                    ? 'bg-primary-container/60 border-primary/30 text-on-primary-container'
                    : 'bg-surface border-outline-variant text-on-surface-variant hover:bg-surface-subtle'
                }`}
                title={
                  lang === 'en'
                    ? 'Toggle between searching all public forums or only the active channel'
                    : 'Alternar entre buscar en todos los foros o solo en el canal activo'
                }
              >
                <Icon name={searchAllForums ? 'public' : 'filter_list'} className="text-[17px]" />
                <span>
                  {searchAllForums
                    ? lang === 'en'
                      ? 'All public forums'
                      : 'Todos los foros'
                    : CATEGORY_META.find((c) => c.id === activeCat)?.slug || activeCat}
                </span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-label text-label-sm text-on-surface-variant">
                {lang === 'en' ? 'Quick keywords:' : 'Temas rápidos:'}
              </span>
              {['soya', 'maiz', 'brachiaria', 'cogollero', 'Montero', 'arroz'].map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => setFilterText(kw)}
                  className={`px-2.5 py-0.5 rounded-full font-label text-label-sm border transition-colors ${
                    trimmed === kw.toLowerCase()
                      ? 'bg-primary text-on-primary border-primary'
                      : 'bg-surface-subtle border-outline-variant text-on-surface-variant hover:text-primary hover:border-primary/40'
                  }`}
                >
                  {kw}
                </button>
              ))}
            </div>

            {trimmed.length > 0 && (
              <span className="font-label text-label-sm text-primary">
                {lang === 'en'
                  ? `Showing ${filteredPosts.length} result(s) across ${
                      searchAllForums ? 'all public forums' : 'selected channel'
                    }`
                  : `Mostrando ${filteredPosts.length} resultado(s) en ${
                      searchAllForums ? 'todos los foros públicos' : 'el canal seleccionado'
                    }`}
              </span>
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {/* Left: Public Forum Channels (3 cols) */}
        <aside className="lg:col-span-3 bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
          <div>
            <h2 className="font-headline text-label-lg text-on-surface">
              {lang === 'en' ? 'Public Forums' : 'Foros Públicos'}
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant mt-0.5">
              {lang === 'en'
                ? 'Open threads & comments only (no private DMs).'
                : 'Solo hilos y comentarios públicos (sin mensajes privados).'}
            </p>
          </div>
          <div className="flex flex-wrap lg:flex-col gap-1">
            {CATEGORY_META.map((c) => {
              const active = activeCat === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveCat(c.id)}
                  className={`flex items-center justify-between gap-2 text-left px-3 py-2 rounded-sm font-label text-label-md transition-colors ${
                    active
                      ? 'bg-primary-container text-on-primary-container'
                      : 'hover:bg-surface-subtle text-on-surface-variant'
                  }`}
                >
                  <span>{lang === 'en' ? c.en : c.es}</span>
                  <span className="font-mono text-mono-sm opacity-70 hidden lg:inline">
                    {c.slug}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Center: Discussion Feed (6 cols) */}
        <section className="lg:col-span-6 flex flex-col gap-gutter-lg">
          {!isAuthenticated && (
            <div className="bg-primary-container/45 border border-primary/25 rounded-lg p-gutter-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Icon name="forum" className="text-[22px] text-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-label text-label-md text-on-surface">
                    {lang === 'en'
                      ? 'Join the public agricultural forum'
                      : 'Únete al foro público agrícola'}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {lang === 'en'
                      ? 'Register with your name and photo to post text or images (no videos), comment, and like.'
                      : 'Regístrate con tu nombre y foto para publicar texto o imágenes (sin videos), comentar y dar like.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    navigate('auth');
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-sm bg-primary text-on-primary font-label text-label-sm whitespace-nowrap"
                >
                  {lang === 'en' ? 'Register' : 'Registrarse'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    navigate('auth');
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-sm border border-outline-variant bg-surface font-label text-label-sm whitespace-nowrap"
                >
                  {lang === 'en' ? 'Sign in' : 'Ingresar'}
                </button>
              </div>
            </div>
          )}

          {/* Reddit-style Sort Bar & Active Forum Header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-headline text-label-lg text-on-surface">
                {trimmed && searchAllForums
                  ? lang === 'en'
                    ? 'Global Search Results'
                    : 'Resultados Globales'
                  : lang === 'en'
                  ? CATEGORY_META.find((c) => c.id === activeCat)?.en
                  : CATEGORY_META.find((c) => c.id === activeCat)?.es}
              </span>
              {trimmed && (
                <button
                  type="button"
                  onClick={() => setFilterText('')}
                  className="font-label text-label-sm text-primary hover:underline"
                >
                  {lang === 'en' ? 'Clear' : 'Limpiar'}
                </button>
              )}
            </div>

            <div className="inline-flex items-center rounded-md border border-outline-variant bg-surface p-1 shrink-0">
              {(
                [
                  { id: 'hot', icon: 'local_fire_department', es: 'Populares', en: 'Hot' },
                  { id: 'new', icon: 'schedule', es: 'Recientes', en: 'New' },
                  { id: 'top', icon: 'trending_up', es: 'Más likes', en: 'Top' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSortBy(tab.id)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xs font-label text-label-sm transition-colors ${
                    sortBy === tab.id
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Icon name={tab.icon} className="text-[15px]" />
                  <span>{lang === 'en' ? tab.en : tab.es}</span>
                </button>
              ))}
            </div>
          </div>

          {filteredPosts.length === 0 ? (
            <div className="bg-surface border border-outline-variant rounded-lg p-gutter-xl text-center flex flex-col items-center gap-gutter-md">
              <Icon name="forum" className="text-[32px] text-on-surface-variant" />
              <p className="font-body text-body-md text-on-surface-variant">
                {lang === 'en'
                  ? 'No discussions match this search or filter. Start the conversation!'
                  : 'No hay discusiones para esta búsqueda o filtro. ¡Inicia la conversación!'}
              </p>
              <button
                type="button"
                onClick={handleOpenPostComposer}
                className="min-h-[44px] px-4 py-2 rounded-sm bg-primary text-on-primary font-label text-label-md"
              >
                {lang === 'en' ? 'Create post' : 'Crear publicación'}
              </button>
            </div>
          ) : (
            filteredPosts.map((post) => {
              const catInfo = CATEGORY_META.find((c) => c.id === post.category);
              const isExpanded = expandedPostId === post.id;
              const isAuthor = Boolean(isAuthenticated && user.id && post.authorId === user.id);

              return (
                <article
                  key={post.id}
                  className="bg-surface border border-outline-variant rounded-lg p-gutter-xl flex flex-col gap-gutter-md"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      {post.avatarUrl ? (
                        <SafeImage
                          src={post.avatarUrl}
                          alt={post.author}
                          className="w-10 h-10 rounded-full object-cover border border-outline-variant shrink-0"
                          fallbackIcon="person"
                        />
                      ) : (
                        <span className="w-10 h-10 rounded-full bg-warning-container text-on-warning-container flex items-center justify-center font-label text-label-md shrink-0">
                          {post.initials}
                        </span>
                      )}
                      <div>
                        <p className="font-label text-label-lg text-on-surface">
                          {post.author}
                        </p>
                        <p className="font-label text-label-sm text-on-surface-variant">
                          {post.municipality} •{' '}
                          <span>{lang === 'en' ? post.date_en : post.date_es}</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      {globalMatchMeta.get(post.id)?.viaComment && (
                        <button
                          type="button"
                          onClick={() => setExpandedPostId(post.id)}
                          className="px-2 py-0.5 rounded-full bg-info-container text-on-info-container font-label text-label-sm hover:opacity-90"
                        >
                          {lang === 'en' ? 'Comment match' : 'En comentarios'}
                        </button>
                      )}
                      <span
                        className={`px-2.5 py-1 rounded-full font-label text-label-sm ${catBadgeStyle(
                          post.category
                        )}`}
                      >
                        {catInfo ? (lang === 'en' ? catInfo.en : catInfo.es) : post.category}
                      </span>
                      {isAuthor && (
                        <button
                          type="button"
                          onClick={() => void deletePost(post.id)}
                          className="w-8 h-8 flex items-center justify-center rounded-sm text-on-surface-variant hover:bg-danger-container hover:text-on-danger-container"
                          aria-label={lang === 'en' ? 'Delete post' : 'Eliminar publicación'}
                        >
                          <Icon name="delete_outline" className="text-[18px]" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-headline text-headline-sm text-on-surface">
                      {lang === 'en' ? post.title_en : post.title_es}
                    </h3>
                    <p className="font-body text-body-md text-on-surface-variant mt-1 whitespace-pre-line">
                      {lang === 'en' ? post.body_en : post.body_es}
                    </p>
                  </div>

                  {post.attachedAnalysisId && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveAnalysisId(post.attachedAnalysisId!);
                        navigate('analysis');
                      }}
                      className="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-sm bg-info-container/60 border border-info/30 text-on-info-container font-label text-label-sm hover:bg-info-container"
                    >
                      <Icon name="analytics" className="text-[16px]" />
                      <span>
                        {post.attachedAnalysisId}: {post.attachedAnalysisTitle}
                      </span>
                    </button>
                  )}

                  {post.imageUrl && (
                    <SafeImage
                      src={post.imageUrl}
                      alt={
                        lang === 'en'
                          ? post.imageAlt_en || post.title_en
                          : post.imageAlt_es || post.title_es
                      }
                      className="w-full max-h-96 object-cover rounded-md border border-outline-variant"
                      fallbackIcon="agriculture"
                      fallbackLabel={post.municipality}
                    />
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-gutter-sm border-t border-outline-variant">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleLikePost(post.id)}
                        className={`inline-flex items-center gap-1.5 min-h-[40px] px-2.5 rounded-sm hover:bg-primary-container/60 hover:text-primary font-label text-label-md transition-colors ${
                          post.upvotedByMe ? 'text-primary bg-primary-container/40' : 'text-on-surface-variant'
                        }`}
                      >
                        <Icon
                          name="thumb_up"
                          filled={Boolean(post.upvotedByMe)}
                          className="text-[18px]"
                        />
                        <span className="tabular-nums">{post.upvotes}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandedPostId(isExpanded ? null : post.id)}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 rounded-sm hover:bg-surface-subtle font-label text-label-md text-on-surface-variant transition-colors"
                      >
                        <Icon name="chat_bubble_outline" className="text-[18px]" />
                        <span className="tabular-nums">{post.replies.length}</span>
                        <span className="hidden sm:inline">
                          {lang === 'en' ? 'Comments' : 'Comentarios'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleSharePost(post)}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 rounded-sm hover:bg-surface-subtle font-label text-label-md text-on-surface-variant transition-colors"
                      >
                        <Icon name="share" className="text-[18px]" />
                        <span className="tabular-nums">{post.shares ?? 0}</span>
                        <span className="hidden sm:inline">
                          {lang === 'en' ? 'Share' : 'Compartir'}
                        </span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={summarizingId === post.id}
                        onClick={() => handleSummarizeToPocket(post)}
                        className="inline-flex items-center gap-1 min-h-[40px] px-2.5 rounded-sm hover:bg-primary-container/50 text-primary font-label text-label-sm transition-colors"
                      >
                        <Icon
                          name={summarizingId === post.id ? 'progress_activity' : 'auto_awesome'}
                          className={`text-[16px] ${summarizingId === post.id ? 'animate-spin' : ''}`}
                        />
                        <span>
                          {lang === 'en' ? 'AI Card' : 'Ficha IA'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleSavePost(post.id)}
                        className={`inline-flex items-center gap-1.5 min-h-[40px] px-2.5 rounded-sm hover:bg-info-container/60 hover:text-on-info-container font-label text-label-md transition-colors ${
                          post.savedToPocket
                            ? 'text-on-info-container bg-info-container/50'
                            : 'text-on-surface-variant'
                        }`}
                      >
                        <Icon
                          name={post.savedToPocket ? 'bookmark' : 'bookmark_border'}
                          filled={Boolean(post.savedToPocket)}
                          className="text-[18px]"
                        />
                        <span>
                          {post.savedToPocket
                            ? lang === 'en'
                              ? 'Saved'
                              : 'Guardado'
                            : lang === 'en'
                            ? 'Save'
                            : 'Guardar'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {actionNotice[post.id] && (
                    <div className="p-2.5 rounded-sm bg-info-container text-on-info-container font-label text-label-sm flex flex-wrap items-center justify-between gap-2">
                      <span>{actionNotice[post.id]}</span>
                      {!isAuthenticated && (
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('register');
                            navigate('auth');
                          }}
                          className="underline font-semibold"
                        >
                          {lang === 'en' ? 'Sign in / Register' : 'Ingresar / Registrarse'}
                        </button>
                      )}
                    </div>
                  )}

                  {summaryFeedback[post.id] && (
                    <div className="p-2 rounded-sm bg-primary-container text-on-primary-container font-label text-label-sm flex items-center justify-between gap-2">
                      <span>{summaryFeedback[post.id]}</span>
                      <button
                        type="button"
                        onClick={() => navigate('agropocket')}
                        className="underline font-semibold"
                      >
                        {lang === 'en' ? 'Open AgroPocket' : 'Ver en AgroPocket'}
                      </button>
                    </div>
                  )}

                  {/* Reddit-style Threaded Public Comments */}
                  {renderCommentTree(post, null, 0)}

                  {/* Top-Level Public Comment Composer */}
                  {isExpanded && (
                    isAuthenticated ? (
                      <form
                        onSubmit={(e) => void handleReplySubmit(e, post.id)}
                        className="flex items-center gap-2 pt-1"
                      >
                        <input
                          type="text"
                          value={replyDrafts[post.id] || ''}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                          placeholder={
                            lang === 'en'
                              ? 'Add a public comment...'
                              : 'Escribe un comentario público...'
                          }
                          className="flex-1 min-h-[40px] px-3 py-1.5 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                        />
                        <button
                          type="submit"
                          className="min-h-[40px] px-3.5 py-1.5 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-md shrink-0"
                        >
                          {lang === 'en' ? 'Comment' : 'Comentar'}
                        </button>
                      </form>
                    ) : (
                      <div className="p-gutter-sm rounded-md bg-surface-subtle border border-outline-variant flex items-center justify-between gap-2">
                        <span className="font-body text-body-sm text-on-surface-variant">
                          {lang === 'en'
                            ? 'Sign in or register to join the comment thread.'
                            : 'Inicia sesión o regístrate para comentar en este hilo.'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('register');
                            navigate('auth');
                          }}
                          className="min-h-[34px] px-3 rounded-sm bg-primary text-on-primary font-label text-label-sm shrink-0"
                        >
                          {lang === 'en' ? 'Sign in' : 'Ingresar'}
                        </button>
                      </div>
                    )
                  )}
                </article>
              );
            })
          )}
        </section>

        {/* Right: Forum Rules, Trending & Regional Alerts (3 cols) */}
        <aside className="lg:col-span-3 flex flex-col gap-gutter-lg">
          <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-sm bg-primary-container text-on-primary-container flex items-center justify-center">
                <Icon name="public" className="text-[16px]" />
              </span>
              <h2 className="font-headline text-label-lg text-on-surface">
                {lang === 'en' ? 'Public Forum Rules' : 'Reglas del Foro'}
              </h2>
            </div>
            <ul className="flex flex-col gap-1.5 font-body text-body-sm text-on-surface-variant">
              <li>
                {lang === 'en'
                  ? '• 100% public discussions and threaded comments (no private messages).'
                  : '• Toda conversación es 100% pública por hilos y comentarios (sin mensajes privados).'}
              </li>
              <li>
                {lang === 'en'
                  ? '• Share text and field photos (JPG, PNG, WEBP, GIF). Videos are blocked.'
                  : '• Comparte texto y fotos de campo (JPG, PNG, WEBP, GIF). No se permiten videos.'}
              </li>
            </ul>
          </div>

          <div className="bg-surface border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center gap-2">
              <span className="w-7 h-7 rounded-sm bg-info-container text-on-info-container flex items-center justify-center">
                <Icon name="trending_up" className="text-[16px]" />
              </span>
              <h2 className="font-headline text-label-lg text-on-surface">
                {lang === 'en' ? 'Trending topics' : 'Temas en tendencia'}
              </h2>
            </div>
            <ul className="flex flex-col gap-gutter-sm font-body text-body-md">
              <li className="pb-2 border-b border-outline-variant">
                <button
                  type="button"
                  onClick={() => setActiveCat('soya')}
                  className="text-left font-label text-label-md text-on-surface hover:text-primary hover:underline"
                >
                  {lang === 'en'
                    ? 'Sprayer calibration before flowering'
                    : 'Calibración de pulverizadoras antes de floración'}
                </button>
                <span className="block font-label text-label-sm text-on-surface-variant mt-0.5 tabular-nums">
                  {lang === 'en' ? '24 replies • Soybean' : '24 respuestas • Soya'}
                </span>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActiveCat('ganaderia')}
                  className="text-left font-label text-label-md text-on-surface hover:text-primary hover:underline"
                >
                  {lang === 'en'
                    ? 'Mineral supplementation during rainy season'
                    : 'Suplementación mineral en época de lluvias'}
                </button>
                <span className="block font-label text-label-sm text-on-surface-variant mt-0.5 tabular-nums">
                  {lang === 'en'
                    ? '16 replies • Livestock'
                    : '16 respuestas • Ganadería'}
                </span>
              </li>
            </ul>
          </div>

          <div className="bg-danger-container/30 border border-danger/30 border-l-4 border-l-danger rounded-lg p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon name="warning" className="text-[18px] text-on-danger-container" />
                <h2 className="font-headline text-label-lg text-on-surface">
                  {lang === 'en' ? 'Nearby alerts' : 'Alertas cercanas'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('alerts')}
                className="font-label text-label-sm text-primary hover:underline"
              >
                {lang === 'en' ? 'View' : 'Ver'}
              </button>
            </div>
            <p className="font-body text-body-md text-on-surface-variant">
              {lang === 'en'
                ? `${alerts.length} active reports across Santa Cruz.`
                : `${alerts.length} reportes activos en Santa Cruz.`}
            </p>
          </div>
        </aside>
        </div>
      </main>

      {/* Create Public Forum Post Modal */}
      {postModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-on-surface/50 flex items-center justify-center p-gutter-lg"
        >
          <div className="bg-surface border border-outline-variant rounded-xl max-w-lg w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-on-surface">
                {lang === 'en'
                  ? 'New public forum post'
                  : 'Nueva publicación en foro público'}
              </h2>
              <button
                type="button"
                onClick={() => setPostModalOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-sm hover:bg-surface-subtle"
                aria-label={lang === 'en' ? 'Close' : 'Cerrar'}
              >
                <Icon name="close" className="text-[20px]" />
              </button>
            </div>

            {postError && (
              <div className="p-gutter-md rounded-md bg-danger-container text-on-danger-container font-body text-body-md flex items-start gap-2">
                <Icon name="error_outline" className="text-[18px] shrink-0 mt-0.5" />
                <span>{postError}</span>
              </div>
            )}

            <form onSubmit={(e) => void handleCreatePost(e)} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Forum Channel' : 'Canal del Foro'}
                </span>
                <select
                  value={newCategory}
                  onChange={(e) =>
                    setNewCategory(e.target.value as CommunityPost['category'])
                  }
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  {CATEGORY_META.filter((c) => c.id !== 'all').map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.slug} — {lang === 'en' ? c.en : c.es}
                    </option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Title' : 'Título'}
                </span>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={180}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en' ? 'Text' : 'Texto'}
                </span>
                <textarea
                  rows={4}
                  required
                  minLength={3}
                  maxLength={5000}
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  className="w-full px-3 py-2 rounded-md border border-outline-variant text-body-md focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en'
                    ? 'Attach AI Analysis (optional)'
                    : 'Adjuntar Análisis IA (opcional)'}
                </span>
                <select
                  value={attachedAnalysisId}
                  onChange={(e) => setAttachedAnalysisId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-md border border-outline-variant text-body-md bg-surface"
                >
                  <option value="">
                    {lang === 'en' ? 'None' : 'Ninguno'}
                  </option>
                  {analyses.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.id} — {a.title}
                    </option>
                  ))}
                </select>
              </label>

              <div className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-on-surface">
                  {lang === 'en'
                    ? 'Image (optional, no videos)'
                    : 'Imagen (opcional, sin videos)'}
                </span>
                <label className="inline-flex items-center gap-2 self-start min-h-[40px] px-3 py-1.5 rounded-sm border border-outline-variant bg-surface-subtle hover:bg-primary-container/40 cursor-pointer font-label text-label-sm">
                  <Icon
                    name={imageUploading ? 'progress_activity' : 'add_a_photo'}
                    className={`text-[18px] ${imageUploading ? 'animate-spin' : ''}`}
                  />
                  <span>
                    {imageUploading
                      ? lang === 'en'
                        ? 'Uploading image...'
                        : 'Subiendo imagen...'
                      : lang === 'en'
                      ? 'Upload image'
                      : 'Subir imagen'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="sr-only"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void handleImagePick(f);
                    }}
                  />
                </label>
                <span className="font-label text-label-sm text-on-surface-variant">
                  {lang === 'en'
                    ? 'JPG, PNG, WEBP, GIF up to 5 MB. Videos are not permitted.'
                    : 'JPG, PNG, WEBP o GIF hasta 5 MB. No se permiten videos.'}
                </span>
                {newImageUrl && (
                  <div className="relative mt-1">
                    <img
                      src={newImageUrl}
                      alt="Preview"
                      className="w-full max-h-44 object-cover rounded-sm border border-outline-variant"
                    />
                    <button
                      type="button"
                      onClick={() => setNewImageUrl(undefined)}
                      className="absolute top-1.5 right-1.5 w-7 h-7 rounded-full bg-surface/90 text-on-surface flex items-center justify-center shadow-sm"
                    >
                      <Icon name="close" className="text-[16px]" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPostModalOpen(false)}
                  className="min-h-[44px] px-4 py-2 rounded-sm border border-outline-variant font-label text-label-md"
                >
                  {lang === 'en' ? 'Cancel' : 'Cancelar'}
                </button>
                <button
                  type="submit"
                  disabled={publishingPost || imageUploading}
                  className="min-h-[44px] px-4 py-2 rounded-sm bg-primary text-on-primary hover:bg-primary-hover font-label text-label-lg disabled:opacity-60"
                >
                  {publishingPost
                    ? lang === 'en'
                      ? 'Publishing...'
                      : 'Publicando...'
                    : lang === 'en'
                    ? 'Publish'
                    : 'Publicar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
};
