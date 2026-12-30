import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Bell,
  FileText,
  Globe,
  LayoutGrid,
  List,
  ListChecks,
  Lock,
  Moon,
  Pin,
  Plus,
  RotateCcw,
  Rows3,
  Search,
  Settings,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  AppSettings,
  AppTab,
  getColorDef,
  getTypographyClasses,
  NOTE_COLORS,
  NoteColorKey,
  NoteFolder,
  NoteRecord,
  NoteType,
  SortMode,
  ViewMode,
} from './types';
import { t } from './i18n';
import { loadNotes, loadSettings, saveNotes, saveSettings } from './utils/storage';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { NoteEditorModal } from './components/NoteEditorModal';
import { CalendarPanel } from './components/CalendarPanel';
import { WidgetPreviewPanel } from './components/WidgetPreviewPanel';
import { SettingsModal } from './components/SettingsModal';
import { PinModal } from './components/PinModal';
import { PWAInstallButton } from './components/PWAInstallButton';

export default function App() {
  const [notes, setNotes] = useState<NoteRecord[]>(() => loadNotes());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [tab, setTab] = useState<AppTab>('notes');
  const [folder, setFolder] = useState<NoteFolder>('ACTIVE');
  const [colorFilter, setColorFilter] = useState<NoteColorKey | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [showFabMenu, setShowFabMenu] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const [pinDialog, setPinDialog] = useState<
    | null
    | { mode: 'verify'; purpose: 'open_note'; noteId: string }
    | { mode: 'verify'; purpose: 'remove_pin' }
    | { mode: 'verify'; purpose: 'change_pin' }
    | { mode: 'set'; lockNoteId?: string }
  >(null);

  const fabRef = useRef<HTMLDivElement>(null);
  const lang = settings.language;
  const isOnline = useOnlineStatus();
  const typo = getTypographyClasses(settings.fontSize, settings.boldText);

  useEffect(() => {
    saveNotes(notes);
  }, [notes]);

  useEffect(() => {
    saveSettings(settings);
    document.documentElement.classList.toggle('dark', settings.theme === 'dark');
    document.documentElement.lang = settings.language;
  }, [settings]);

  useEffect(() => {
    if (!showFabMenu) return;
    const onDocClick = (e: MouseEvent) => {
      if (fabRef.current && !fabRef.current.contains(e.target as Node)) {
        setShowFabMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [showFabMenu]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = notes.filter((n) => {
      if (n.folder !== folder) return false;
      if (colorFilter !== 'ALL' && n.colorKey !== colorFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        n.items.some((i) => i.text.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      switch (settings.sortMode) {
        case 'created_desc':
          return b.createdAt - a.createdAt;
        case 'alpha_asc':
          return (a.title || '').localeCompare(b.title || '', lang);
        case 'color': {
          const diff = getColorDef(a.colorKey).order - getColorDef(b.colorKey).order;
          return diff !== 0 ? diff : b.updatedAt - a.updatedAt;
        }
        case 'modified_desc':
        default:
          return b.updatedAt - a.updatedAt;
      }
    });
  }, [notes, folder, colorFilter, searchQuery, settings.sortMode, lang]);

  const createNote = (type: NoteType, calendarDate: string | null = null, initialTitle = '') => {
    const now = Date.now();
    const newNote: NoteRecord = {
      id: `note-${now}-${Math.random().toString(36).slice(2, 6)}`,
      title: initialTitle,
      content: '',
      type,
      colorKey: type === 'CHECKLIST' ? 'yellow' : colorFilter !== 'ALL' ? colorFilter : 'yellow',
      isPinned: false,
      isLocked: false,
      folder: 'ACTIVE',
      calendarDate,
      items: [],
      reminder: null,
      createdAt: now,
      updatedAt: now,
    };
    setNotes((prev) => [newNote, ...prev]);
    setFolder('ACTIVE');
    setActiveNoteId(newNote.id);
    setShowFabMenu(false);
  };

  const openNote = (note: NoteRecord) => {
    if (note.isLocked && note.folder !== 'TRASH' && settings.masterPinHash) {
      setPinDialog({ mode: 'verify', purpose: 'open_note', noteId: note.id });
    } else {
      setActiveNoteId(note.id);
    }
  };

  const updateNote = (updated: NoteRecord) => {
    setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
  };

  const openOrCreateWikiLink = (title: string) => {
    const target = notes.find(
      (n) => n.folder !== 'TRASH' && n.title.trim().toLowerCase() === title.trim().toLowerCase()
    );
    if (target) {
      setActiveNoteId(target.id);
    } else {
      createNote('TEXT', null, title.trim());
    }
  };

  const moveNoteToTrash = (id: string) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, folder: 'TRASH', reminder: null, updatedAt: Date.now() } : n))
    );
  };

  const restoreNote = (id: string) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, folder: 'ACTIVE', updatedAt: Date.now() } : n))
    );
  };

  const archiveToggle = (id: string) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id
          ? { ...n, folder: n.folder === 'ARCHIVED' ? 'ACTIVE' : 'ARCHIVED', updatedAt: Date.now() }
          : n
      )
    );
  };

  const deleteForever = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const emptyTrash = () => {
    setNotes((prev) => prev.filter((n) => n.folder !== 'TRASH'));
    showToast(t(lang, 'emptyTrash'));
  };

  const activeNote = notes.find((n) => n.id === activeNoteId) ?? null;

  const formatDate = (ms: number) =>
    new Date(ms).toLocaleDateString(lang === 'el' ? 'el-GR' : 'en-US', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

  const navItems: Array<{ id: AppTab; label: string }> = [
    { id: 'notes', label: t(lang, 'navNotes') },
    { id: 'calendar', label: t(lang, 'navCalendar') },
    { id: 'widgets', label: t(lang, 'navWidgets') },
  ];

  const folderCounts = useMemo(
    () => ({
      ACTIVE: notes.filter((n) => n.folder === 'ACTIVE').length,
      ARCHIVED: notes.filter((n) => n.folder === 'ARCHIVED').length,
      TRASH: notes.filter((n) => n.folder === 'TRASH').length,
    }),
    [notes]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F4F0] dark:bg-[#121210] text-[#1C1B18] dark:text-[#EDEBE6]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-black/8 dark:border-white/10 bg-[#F5F4F0]/90 dark:bg-[#121210]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
          <button
            onClick={() => setTab('notes')}
            className="text-lg font-extrabold tracking-tight text-[#1C1B18] dark:text-[#EDEBE6] whitespace-nowrap shrink-0"
          >
            {t(lang, 'appName')}
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  tab === item.id
                    ? 'border-[#1C1B18] dark:border-[#EDEBE6] text-[#1C1B18] dark:text-[#EDEBE6] font-semibold'
                    : 'border-transparent text-[#636159] dark:text-[#A3A096] hover:text-[#1C1B18] dark:hover:text-[#EDEBE6]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <PWAInstallButton
            lang={lang}
            fallback={
              <button
                onClick={() => createNote('TEXT')}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#1C1B18] text-white dark:bg-[#EDEBE6] dark:text-[#121210] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                {t(lang, 'textNote')}
              </button>
            }
          />
        </div>

        {/* Mobile navigation row */}
        <nav className="md:hidden flex items-center gap-5 px-5 pb-2.5 overflow-x-auto text-xs font-medium border-t border-black/5 dark:border-white/5 pt-2">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
                tab === item.id
                  ? 'border-[#1C1B18] dark:border-[#EDEBE6] font-semibold'
                  : 'border-transparent text-[#636159] dark:text-[#A3A096]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-5 sm:px-8 py-6 sm:py-8">
        {/* Workspace Utility Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-black/6 dark:border-white/8">
          <div className="text-xs text-[#636159] dark:text-[#A3A096]">
            {t(lang, 'offlineNotice')}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => updateSettings({ language: lang === 'en' ? 'el' : 'en' })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-[#1C1C19] border border-black/10 dark:border-white/10 hover:opacity-85 whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5" />
              {lang === 'en' ? 'Ελληνικά' : 'English'}
            </button>
            <button
              onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
              aria-label={t(lang, 'theme')}
              className="w-8 h-8 rounded-lg flex items-center justify-center bg-white dark:bg-[#1C1C19] border border-black/10 dark:border-white/10 hover:opacity-85"
            >
              {settings.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => setShowSettings(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-[#1C1C19] border border-black/10 dark:border-white/10 hover:opacity-85 whitespace-nowrap"
            >
              <Settings className="w-3.5 h-3.5" />
              {t(lang, 'settings')}
            </button>
          </div>
        </div>

        {tab === 'notes' && (
          <div className="space-y-6">
            {/* Search, Folders, View Mode & Sort Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#636159] dark:text-[#A3A096]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t(lang, 'searchPlaceholder')}
                  className="w-full h-10 pl-10 pr-4 rounded-xl bg-white dark:bg-[#1C1C19] border border-black/10 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/70"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {/* Folders Segmented Control */}
                <div className="flex items-center gap-1 p-1 rounded-lg bg-black/5 dark:bg-white/8">
                  {(['ACTIVE', 'ARCHIVED', 'TRASH'] as NoteFolder[]).map((f) => (
                    <button
                      key={f}
                      onClick={() => setFolder(f)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap tabular-nums ${
                        folder === f
                          ? 'bg-white dark:bg-[#2A2A26] text-[#1C1B18] dark:text-[#EDEBE6] shadow-sm'
                          : 'text-[#636159] dark:text-[#A3A096]'
                      }`}
                    >
                      {t(lang, f === 'ACTIVE' ? 'notes' : f === 'ARCHIVED' ? 'archive' : 'trash')} ({folderCounts[f]})
                    </button>
                  ))}
                </div>

                {/* View Mode */}
                <div className="flex items-center gap-1 p-1 rounded-lg bg-black/5 dark:bg-white/8">
                  {([
                    { key: 'list', icon: List, label: t(lang, 'viewList') },
                    { key: 'grid', icon: LayoutGrid, label: t(lang, 'viewGrid') },
                    { key: 'details', icon: Rows3, label: t(lang, 'viewDetails') },
                  ] as Array<{ key: ViewMode; icon: typeof List; label: string }>).map((m) => (
                    <button
                      key={m.key}
                      onClick={() => updateSettings({ viewMode: m.key })}
                      title={m.label}
                      className={`w-8 h-8 rounded-md flex items-center justify-center transition-colors ${
                        settings.viewMode === m.key
                          ? 'bg-white dark:bg-[#2A2A26] text-[#1C1B18] dark:text-[#EDEBE6] shadow-sm'
                          : 'text-[#636159] dark:text-[#A3A096]'
                      }`}
                    >
                      <m.icon className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>

                {/* Sort Select */}
                <select
                  value={settings.sortMode}
                  onChange={(e) => updateSettings({ sortMode: e.target.value as SortMode })}
                  aria-label="Sort notes"
                  className="h-9 px-3 rounded-lg bg-white dark:bg-[#1C1C19] border border-black/10 dark:border-white/10 text-xs font-semibold focus:outline-none"
                >
                  <option value="modified_desc">{t(lang, 'sortModified')}</option>
                  <option value="created_desc">{t(lang, 'sortCreated')}</option>
                  <option value="alpha_asc">{t(lang, 'sortAlpha')}</option>
                  <option value="color">{t(lang, 'sortColor')}</option>
                </select>
              </div>
            </div>

            {/* Quick Color Filter Bar */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => setColorFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                  colorFilter === 'ALL'
                    ? 'bg-[#1C1B18] text-white dark:bg-[#EDEBE6] dark:text-[#121210] border-transparent'
                    : 'bg-transparent border-black/12 dark:border-white/15 text-[#636159] dark:text-[#A3A096]'
                }`}
              >
                {t(lang, 'allColors')}
              </button>
              {NOTE_COLORS.map((c) => (
                <button
                  key={c.key}
                  onClick={() => setColorFilter(colorFilter === c.key ? 'ALL' : c.key)}
                  title={lang === 'el' ? c.labelEl : c.labelEn}
                  aria-label={lang === 'el' ? c.labelEl : c.labelEn}
                  className={`w-7 h-7 rounded-full shrink-0 border-2 transition-transform hover:scale-110 ${
                    colorFilter === c.key
                      ? 'border-[#1C1B18] dark:border-[#EDEBE6] scale-110'
                      : 'border-black/15 dark:border-white/20'
                  }`}
                  style={{ backgroundColor: c.header }}
                />
              ))}
            </div>

            {/* Notes List / Grid / Details */}
            {filteredNotes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 py-16 px-6 text-center text-sm text-[#636159] dark:text-[#A3A096]">
                {t(lang, folder === 'ARCHIVED' ? 'emptyArchive' : folder === 'TRASH' ? 'emptyTrash' : 'emptyNotes')}
              </div>
            ) : (
              <div
                className={
                  settings.viewMode === 'grid'
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 items-stretch'
                    : 'space-y-2.5'
                }
              >
                {filteredNotes.map((note) => {
                  const color = getColorDef(note.colorKey);
                  const isDarkSurface = settings.theme === 'dark' || note.colorKey === 'black';
                  const bg = settings.theme === 'dark' ? color.bgDark : color.bgLight;
                  const fg = isDarkSurface ? color.textDark : color.textLight;
                  const allDone =
                    note.type === 'CHECKLIST' &&
                    note.items.length > 0 &&
                    note.items.every((i) => i.isChecked);
                  const doneCount = note.items.filter((i) => i.isChecked).length;

                  return (
                    <div
                      key={note.id}
                      onClick={() => openNote(note)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          openNote(note);
                        }
                      }}
                      className={`group rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all cursor-pointer flex ${
                        settings.viewMode === 'grid' ? 'flex-col min-h-[168px]' : 'flex-row items-stretch'
                      }`}
                      style={{ backgroundColor: bg, color: fg }}
                    >
                      <div
                        className={settings.viewMode === 'grid' ? 'h-2 w-full shrink-0' : 'w-1.5 shrink-0'}
                        style={{ backgroundColor: color.header }}
                      />

                      <div className="flex-1 p-4 flex flex-col justify-between min-w-0">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3
                              className={`${typo.weightTitle} leading-snug ${
                                settings.viewMode === 'list' ? `${typo.cardTitle} truncate` : `${typo.cardTitleGrid} line-clamp-2`
                              } ${allDone ? 'line-through opacity-70' : ''}`}
                            >
                              {note.title || t(lang, 'untitled')}
                            </h3>
                            <div className="flex items-center gap-1.5 opacity-70 shrink-0 pt-0.5">
                              {note.isPinned && <Pin className="w-3.5 h-3.5" />}
                              {note.isLocked && <Lock className="w-3.5 h-3.5" />}
                              {note.reminder?.isEnabled && <Bell className="w-3.5 h-3.5" />}
                            </div>
                          </div>

                          <div className={`mt-1.5 ${typo.cardBody} ${typo.weightBody} opacity-85 ${settings.viewMode === 'list' ? 'truncate' : 'line-clamp-4 whitespace-pre-line leading-relaxed'}`}>
                            {note.isLocked ? (
                              t(lang, 'lockedPreview')
                            ) : note.type === 'CHECKLIST' ? (
                              settings.viewMode === 'list' ? (
                                t(lang, 'checklistProgress', { done: doneCount, total: note.items.length })
                              ) : note.items.length === 0 ? (
                                t(lang, 'emptyChecklist')
                              ) : (
                                <div className="space-y-1 mt-1">
                                  {note.items.slice(0, settings.viewMode === 'grid' ? 5 : 4).map((it) => (
                                    <div key={it.id} className="truncate">
                                      <span className="mr-1.5">{it.isChecked ? '☑' : '☐'}</span>
                                      <span className={it.isChecked ? 'line-through opacity-65' : ''}>
                                        {it.text}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )
                            ) : (
                              note.content
                            )}
                          </div>
                        </div>

                        <div className="mt-3 pt-2 flex items-center justify-between gap-2 text-[11px] opacity-65 tabular-nums">
                          <span className="truncate">
                            {note.type === 'CHECKLIST' ? t(lang, 'checklist') : t(lang, 'textNote')} · {formatDate(note.updatedAt)}
                          </span>

                          <div
                            className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {folder === 'TRASH' ? (
                              <>
                                <button
                                  onClick={() => restoreNote(note.id)}
                                  title={t(lang, 'restore')}
                                  className="p-1 rounded hover:bg-black/15"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => deleteForever(note.id)}
                                  title={t(lang, 'deleteForever')}
                                  className="p-1 rounded hover:bg-black/15"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  onClick={() => updateNote({ ...note, isPinned: !note.isPinned, updatedAt: Date.now() })}
                                  title={t(lang, note.isPinned ? 'unpin' : 'pinToTop')}
                                  className="p-1 rounded hover:bg-black/15"
                                >
                                  <Pin className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => archiveToggle(note.id)}
                                  title={t(lang, folder === 'ARCHIVED' ? 'moveToNotes' : 'moveToArchive')}
                                  className="p-1 rounded hover:bg-black/15"
                                >
                                  <Archive className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => moveNoteToTrash(note.id)}
                                  title={t(lang, 'moveToTrash')}
                                  className="p-1 rounded hover:bg-black/15"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'calendar' && (
          <CalendarPanel
            notes={notes}
            lang={lang}
            theme={settings.theme}
            fontSize={settings.fontSize}
            boldText={settings.boldText}
            onOpenNote={openNote}
            onCreateForDate={(dateIso, type) => createNote(type, dateIso)}
          />
        )}

        {tab === 'widgets' && (
          <WidgetPreviewPanel
            notes={notes}
            settings={settings}
            onUpdateSettings={updateSettings}
            onOpenNote={openNote}
          />
        )}
      </main>

      {/* Primary Floating Action Button (+): Text Note or Checklist */}
      {tab === 'notes' && folder === 'ACTIVE' && (
        <div ref={fabRef} className="fixed bottom-6 right-6 z-30 flex flex-col items-end gap-2.5">
          {showFabMenu && (
            <div className="rounded-xl bg-white dark:bg-[#1E1E1B] border border-black/10 dark:border-white/10 shadow-xl p-1.5 min-w-[180px]">
              <button
                onClick={() => createNote('TEXT')}
                className="w-full px-3.5 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/10 text-left"
              >
                <FileText className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                {t(lang, 'textNote')}
              </button>
              <button
                onClick={() => createNote('CHECKLIST')}
                className="w-full px-3.5 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2.5 hover:bg-black/5 dark:hover:bg-white/10 text-left"
              >
                <ListChecks className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                {t(lang, 'checklist')}
              </button>
            </div>
          )}
          <button
            onClick={() => setShowFabMenu((v) => !v)}
            aria-label={t(lang, 'newNote')}
            className="w-14 h-14 rounded-2xl bg-[#1C1B18] text-white dark:bg-[#E8C840] dark:text-[#1C1B18] shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-transform"
          >
            <Plus className={`w-6 h-6 transition-transform ${showFabMenu ? 'rotate-45' : ''}`} />
          </button>
        </div>
      )}

      {/* Note / Checklist Editor Modal */}
      {activeNote && (
        <NoteEditorModal
          note={activeNote}
          lang={lang}
          theme={settings.theme}
          fontSize={settings.fontSize}
          boldText={settings.boldText}
          hasPinConfigured={Boolean(settings.masterPinHash)}
          onChange={updateNote}
          onClose={() => setActiveNoteId(null)}
          onOpenWikiLink={openOrCreateWikiLink}
          onRequestSetPinAndLock={(noteId) => setPinDialog({ mode: 'set', lockNoteId: noteId })}
          onMoveToTrash={moveNoteToTrash}
          onRestore={restoreNote}
          onDeleteForever={deleteForever}
          onArchiveToggle={archiveToggle}
          onToast={showToast}
        />
      )}

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          notes={notes}
          onClose={() => setShowSettings(false)}
          onUpdateSettings={updateSettings}
          onRequestSetPin={() => {
            if (settings.masterPinHash) {
              setPinDialog({ mode: 'verify', purpose: 'change_pin' });
            } else {
              setPinDialog({ mode: 'set' });
            }
          }}
          onRequestRemovePin={() => setPinDialog({ mode: 'verify', purpose: 'remove_pin' })}
          onImportNotes={(imported, importedSettings) => {
            setNotes(imported);
            if (importedSettings) {
              updateSettings({
                language: importedSettings.language ?? settings.language,
                theme: importedSettings.theme ?? settings.theme,
                masterPinHash: importedSettings.masterPinHash ?? settings.masterPinHash,
                fontSize: importedSettings.fontSize ?? settings.fontSize,
                boldText: importedSettings.boldText ?? settings.boldText,
              });
            }
          }}
          onEmptyTrash={emptyTrash}
          onToast={showToast}
        />
      )}

      {/* Master PIN Modal */}
      {pinDialog && (
        <PinModal
          mode={pinDialog.mode}
          lang={lang}
          storedHash={settings.masterPinHash}
          onClose={() => setPinDialog(null)}
          onVerified={() => {
            if (pinDialog.mode !== 'verify') return;
            if (pinDialog.purpose === 'open_note') {
              setActiveNoteId(pinDialog.noteId);
            } else if (pinDialog.purpose === 'remove_pin') {
              updateSettings({ masterPinHash: null });
              setNotes((prev) => prev.map((n) => ({ ...n, isLocked: false })));
              showToast(t(lang, 'pinDisabled'));
            } else if (pinDialog.purpose === 'change_pin') {
              setTimeout(() => setPinDialog({ mode: 'set' }), 50);
            }
          }}
          onPinSet={(hash) => {
            updateSettings({ masterPinHash: hash });
            if (pinDialog.mode === 'set' && pinDialog.lockNoteId) {
              setNotes((prev) =>
                prev.map((n) =>
                  n.id === pinDialog.lockNoteId ? { ...n, isLocked: true, updatedAt: Date.now() } : n
                )
              );
            }
            showToast(t(lang, 'pinEnabled'));
          }}
        />
      )}

      {/* Offline Connectivity Notice */}
      {!isOnline && (
        <div className="fixed bottom-6 left-6 z-40 px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-semibold shadow-lg">
          {t(lang, 'offlineBanner')}
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#1C1B18] text-white dark:bg-[#EDEBE6] dark:text-[#121210] text-xs font-semibold shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
