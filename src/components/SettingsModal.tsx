import { useRef } from 'react';
import { Bold, Download, Globe, KeyRound, Moon, Sun, Trash2, Type, Upload, X } from 'lucide-react';
import { AppSettings, FontSizeMode, NoteRecord } from '../types';
import { t } from '../i18n';

interface SettingsModalProps {
  settings: AppSettings;
  notes: NoteRecord[];
  onClose: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onRequestSetPin: () => void;
  onRequestRemovePin: () => void;
  onImportNotes: (imported: NoteRecord[], importedSettings?: Partial<AppSettings>) => void;
  onEmptyTrash: () => void;
  onToast: (msg: string) => void;
}

export function SettingsModal({
  settings,
  notes,
  onClose,
  onUpdateSettings,
  onRequestSetPin,
  onRequestRemovePin,
  onImportNotes,
  onEmptyTrash,
  onToast,
}: SettingsModalProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const lang = settings.language;

  const handleExport = () => {
    const payload = {
      app: 'ChromaNoteOffline',
      version: 1,
      exportedAt: Date.now(),
      notes,
      settings: {
        language: settings.language,
        theme: settings.theme,
        viewMode: settings.viewMode,
        sortMode: settings.sortMode,
        masterPinHash: settings.masterPinHash,
        fontSize: settings.fontSize,
        boldText: settings.boldText,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'chromanote_backup.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast(t(lang, 'exportSuccess', { count: notes.length }));
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!Array.isArray(parsed.notes)) throw new Error('Invalid format');
      const normalized: NoteRecord[] = parsed.notes.map((n: Record<string, unknown>, idx: number) => ({
        id: typeof n.id === 'string' ? n.id : `imp-${Date.now()}-${idx}`,
        title: String(n.title ?? ''),
        content: String(n.content ?? ''),
        type: n.type === 'CHECKLIST' ? 'CHECKLIST' : 'TEXT',
        colorKey: typeof n.colorKey === 'string' ? n.colorKey : 'yellow',
        isPinned: Boolean(n.isPinned),
        isLocked: Boolean(n.isLocked),
        folder: n.folder === 'ARCHIVED' || n.folder === 'TRASH' ? n.folder : 'ACTIVE',
        calendarDate: typeof n.calendarDate === 'string' ? n.calendarDate : null,
        items: Array.isArray(n.items)
          ? n.items.map((it: Record<string, unknown>, j: number) => ({
              id: typeof it.id === 'string' ? it.id : `ci-${idx}-${j}`,
              text: String(it.text ?? ''),
              isChecked: Boolean(it.isChecked),
            }))
          : [],
        reminder: null,
        createdAt: typeof n.createdAt === 'number' ? n.createdAt : Date.now(),
        updatedAt: typeof n.updatedAt === 'number' ? n.updatedAt : Date.now(),
      }));
      onImportNotes(normalized, parsed.settings);
      onToast(t(lang, 'importSuccess', { count: normalized.length }));
      onClose();
    } catch {
      onToast(t(lang, 'importError'));
    } finally {
      e.target.value = '';
    }
  };

  const trashCount = notes.filter((n) => n.folder === 'TRASH').length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#1E1E1B] border border-black/10 dark:border-white/10 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/8 dark:border-white/10">
          <h2 className="text-lg font-bold text-[#1C1B18] dark:text-[#EDEBE6]">
            {t(lang, 'settings')}
          </h2>
          <button
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 text-[#636159] dark:text-[#A3A096]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-black/6 dark:divide-white/8 max-h-[75vh] overflow-y-auto">
          {/* Language */}
          <div className="px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Globe className="w-4 h-4 text-[#636159] dark:text-[#A3A096]" />
              <div>
                <div className="text-sm font-semibold text-[#1C1B18] dark:text-[#EDEBE6]">
                  {t(lang, 'language')}
                </div>
                <div className="text-xs text-[#636159] dark:text-[#A3A096]">
                  English · Ελληνικά
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F5F4F0] dark:bg-[#121210]">
              <button
                onClick={() => onUpdateSettings({ language: 'en' })}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-white dark:bg-[#2A2A26] text-[#1C1B18] dark:text-[#EDEBE6] shadow-sm'
                    : 'text-[#636159] dark:text-[#A3A096]'
                }`}
              >
                English
              </button>
              <button
                onClick={() => onUpdateSettings({ language: 'el' })}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  lang === 'el'
                    ? 'bg-white dark:bg-[#2A2A26] text-[#1C1B18] dark:text-[#EDEBE6] shadow-sm'
                    : 'text-[#636159] dark:text-[#A3A096]'
                }`}
              >
                Ελληνικά
              </button>
            </div>
          </div>

          {/* Theme */}
          <div className="px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {settings.theme === 'dark' ? (
                <Moon className="w-4 h-4 text-[#636159] dark:text-[#A3A096]" />
              ) : (
                <Sun className="w-4 h-4 text-[#636159] dark:text-[#A3A096]" />
              )}
              <div className="text-sm font-semibold text-[#1C1B18] dark:text-[#EDEBE6]">
                {t(lang, 'theme')}
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F5F4F0] dark:bg-[#121210]">
              <button
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  settings.theme === 'light'
                    ? 'bg-white dark:bg-[#2A2A26] text-[#1C1B18] dark:text-[#EDEBE6] shadow-sm'
                    : 'text-[#636159] dark:text-[#A3A096]'
                }`}
              >
                {t(lang, 'light')}
              </button>
              <button
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  settings.theme === 'dark'
                    ? 'bg-white dark:bg-[#2A2A26] text-[#1C1B18] dark:text-[#EDEBE6] shadow-sm'
                    : 'text-[#636159] dark:text-[#A3A096]'
                }`}
              >
                {t(lang, 'dark')}
              </button>
            </div>
          </div>

          {/* Font Size */}
          <div className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Type className="w-4 h-4 text-[#636159] dark:text-[#A3A096]" />
              <div>
                <div className="text-sm font-semibold text-[#1C1B18] dark:text-[#EDEBE6]">
                  {t(lang, 'fontSize')}
                </div>
                <div className="text-xs text-[#636159] dark:text-[#A3A096]">
                  {t(lang, settings.fontSize === 'normal' ? 'fontNormal' : settings.fontSize === 'large' ? 'fontLarge' : 'fontXLarge')}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F5F4F0] dark:bg-[#121210]">
              {([
                { key: 'normal', label: t(lang, 'fontNormal') },
                { key: 'large', label: t(lang, 'fontLarge') },
                { key: 'xlarge', label: t(lang, 'fontXLarge') },
              ] as Array<{ key: FontSizeMode; label: string }>).map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => onUpdateSettings({ fontSize: opt.key })}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                    settings.fontSize === opt.key
                      ? 'bg-white dark:bg-[#2A2A26] text-[#1C1B18] dark:text-[#EDEBE6] shadow-sm'
                      : 'text-[#636159] dark:text-[#A3A096]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Bold / High-Contrast Text */}
          <div className="px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Bold className="w-4 h-4 text-[#636159] dark:text-[#A3A096]" />
              <div>
                <div className="text-sm font-semibold text-[#1C1B18] dark:text-[#EDEBE6]">
                  {t(lang, 'boldText')}
                </div>
                <div className="text-xs text-[#636159] dark:text-[#A3A096]">
                  {t(lang, 'boldTextDesc')}
                </div>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.boldText}
              aria-label={t(lang, 'boldText')}
              onClick={() => onUpdateSettings({ boldText: !settings.boldText })}
              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                settings.boldText
                  ? 'bg-[#1C1B18] dark:bg-[#E8C840]'
                  : 'bg-black/15 dark:bg-white/20'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white dark:bg-[#121210] shadow-sm transition-transform ${
                  settings.boldText ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Master PIN */}
          <div className="px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <KeyRound className="w-4 h-4 text-[#636159] dark:text-[#A3A096]" />
              <div>
                <div className="text-sm font-semibold text-[#1C1B18] dark:text-[#EDEBE6]">
                  {t(lang, 'masterPin')}
                </div>
                <div className="text-xs text-[#636159] dark:text-[#A3A096]">
                  {t(lang, settings.masterPinHash ? 'pinEnabled' : 'pinDisabled')}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={onRequestSetPin}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#F5F4F0] dark:bg-[#2A2A26] text-[#1C1B18] dark:text-[#EDEBE6] hover:opacity-80 whitespace-nowrap"
              >
                {t(lang, settings.masterPinHash ? 'changePin' : 'setPin')}
              </button>
              {settings.masterPinHash && (
                <button
                  onClick={onRequestRemovePin}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg text-red-600 dark:text-red-400 hover:bg-red-500/10 whitespace-nowrap"
                >
                  {t(lang, 'removePin')}
                </button>
              )}
            </div>
          </div>

          {/* Backup & Restore */}
          <div className="px-6 py-4 space-y-3">
            <div className="text-xs font-semibold text-[#636159] dark:text-[#A3A096]">
              {t(lang, 'backupTitle')}
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleExport}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1C1B18] text-white dark:bg-[#EDEBE6] dark:text-[#121210] hover:opacity-90"
              >
                <Download className="w-3.5 h-3.5" />
                {t(lang, 'exportJson')}
              </button>
              <button
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#F5F4F0] dark:bg-[#2A2A26] text-[#1C1B18] dark:text-[#EDEBE6] hover:opacity-90"
              >
                <Upload className="w-3.5 h-3.5" />
                {t(lang, 'importJson')}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleImportFile}
              />
            </div>
          </div>

          {/* Empty Trash */}
          <div className="px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Trash2 className="w-4 h-4 text-[#636159] dark:text-[#A3A096]" />
              <div>
                <div className="text-sm font-semibold text-[#1C1B18] dark:text-[#EDEBE6]">
                  {t(lang, 'emptyTrashAction')}
                </div>
                <div className="text-xs text-[#636159] dark:text-[#A3A096] tabular-nums">
                  {trashCount} {t(lang, 'trash').toLowerCase()}
                </div>
              </div>
            </div>
            <button
              disabled={trashCount === 0}
              onClick={() => {
                if (window.confirm(t(lang, 'emptyTrashConfirm'))) {
                  onEmptyTrash();
                }
              }}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-lg text-red-600 dark:text-red-400 border border-red-500/20 hover:bg-red-500/10 disabled:opacity-40 whitespace-nowrap"
            >
              {t(lang, 'emptyTrashAction')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
