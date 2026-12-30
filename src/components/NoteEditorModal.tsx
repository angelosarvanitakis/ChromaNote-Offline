import { useEffect, useState } from 'react';
import {
  Archive,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bell,
  Calendar,
  Check,
  ClipboardPaste,
  Eye,
  GripVertical,
  Lock,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  FontSizeMode,
  getColorDef,
  getTypographyClasses,
  LanguageCode,
  NOTE_COLORS,
  NoteRecord,
  RepeatMode,
  ThemeMode,
} from '../types';
import { t } from '../i18n';

interface NoteEditorModalProps {
  note: NoteRecord;
  lang: LanguageCode;
  theme: ThemeMode;
  fontSize: FontSizeMode;
  boldText: boolean;
  hasPinConfigured: boolean;
  onChange: (updated: NoteRecord) => void;
  onClose: () => void;
  onOpenWikiLink: (title: string) => void;
  onRequestSetPinAndLock: (noteId: string) => void;
  onMoveToTrash: (noteId: string) => void;
  onRestore: (noteId: string) => void;
  onDeleteForever: (noteId: string) => void;
  onArchiveToggle: (noteId: string) => void;
  onToast: (msg: string) => void;
}

function formatDatetimeLocal(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function NoteEditorModal({
  note,
  lang,
  theme,
  fontSize,
  boldText,
  hasPinConfigured,
  onChange,
  onClose,
  onOpenWikiLink,
  onRequestSetPinAndLock,
  onMoveToTrash,
  onRestore,
  onDeleteForever,
  onArchiveToggle,
  onToast,
}: NoteEditorModalProps) {
  const [textReadMode, setTextReadMode] = useState(false);
  const [checklistEditMode, setChecklistEditMode] = useState(note.items.length === 0);
  const [newItemText, setNewItemText] = useState('');
  const [showColors, setShowColors] = useState(false);
  const [showReminder, setShowReminder] = useState(false);
  const [showPasteModal, setShowPasteModal] = useState(false);
  const [pasteBuffer, setPasteBuffer] = useState('');
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const [remDateStr, setRemDateStr] = useState(() =>
    note.reminder ? formatDatetimeLocal(note.reminder.triggerAtMillis) : formatDatetimeLocal(Date.now() + 3600_000)
  );
  const [remAllDay, setRemAllDay] = useState(note.reminder?.isAllDay ?? false);
  const [remRepeat, setRemRepeat] = useState<RepeatMode>(note.reminder?.repeatMode ?? 'NONE');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !showPasteModal && !showReminder) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, showPasteModal, showReminder]);

  const color = getColorDef(note.colorKey);
  const isDarkSurface = theme === 'dark' || note.colorKey === 'black';
  const bg = theme === 'dark' ? color.bgDark : color.bgLight;
  const fg = isDarkSurface ? color.textDark : color.textLight;
  const typo = getTypographyClasses(fontSize, boldText);

  const update = (patch: Partial<NoteRecord>) => {
    onChange({
      ...note,
      ...patch,
      updatedAt: Date.now(),
    });
  };

  const handlePastePlain = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        update({ content: note.content ? `${note.content}\n${text}` : text });
        onToast(t(lang, 'pastedPlain'));
        return;
      }
    } catch {
      // Fallback modal strips rich formatting cleanly
    }
    setPasteBuffer('');
    setShowPasteModal(true);
  };

  const addChecklistItem = () => {
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    update({
      items: [
        ...note.items,
        { id: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text: trimmed, isChecked: false },
      ],
    });
    setNewItemText('');
  };

  const moveItem = (from: number, to: number) => {
    if (to < 0 || to >= note.items.length || from === to) return;
    const copy = [...note.items];
    const [moved] = copy.splice(from, 1);
    copy.splice(to, 0, moved);
    update({ items: copy });
  };

  const allChecklistDone =
    note.type === 'CHECKLIST' && note.items.length > 0 && note.items.every((i) => i.isChecked);

  const renderInteractiveContent = (raw: string) => {
    // Splits text on [[Wiki Links]] and URLs
    const regex = /(\[\[[^[\]]+\]\]|https?:\/\/[^\s]+)/g;
    const parts = raw.split(regex);
    return parts.map((part, idx) => {
      if (part.startsWith('[[') && part.endsWith(']]')) {
        const title = part.slice(2, -2).trim();
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onOpenWikiLink(title)}
            className="underline font-semibold decoration-2 underline-offset-2 hover:opacity-80"
            style={{ color: isDarkSurface ? '#93C5FD' : '#1D4ED8' }}
          >
            [[{title}]]
          </button>
        );
      }
      if (/^https?:\/\//.test(part)) {
        return (
          <a
            key={idx}
            href={part}
            target="_blank"
            rel="noopener noreferrer"
            className="underline decoration-1 underline-offset-2 hover:opacity-80"
            style={{ color: isDarkSurface ? '#93C5FD' : '#1D4ED8' }}
          >
            {part}
          </a>
        );
      }
      return <span key={idx}>{part}</span>;
    });
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-6">
      <div
        className="w-full h-full sm:h-[88vh] sm:max-w-3xl sm:rounded-2xl overflow-hidden flex flex-col shadow-2xl"
        style={{ backgroundColor: bg, color: fg }}
      >
        {/* Colored Top Header Strip */}
        <div
          className="px-4 py-3 flex items-center justify-between gap-2 shrink-0"
          style={{ backgroundColor: color.header, color: note.colorKey === 'black' ? '#F3F3F5' : '#1C1B18' }}
        >
          <button
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold hover:bg-black/10 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t(lang, 'back')}</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setShowColors((v) => !v)}
              title={t(lang, 'color')}
              className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/10"
            >
              <span
                className="w-4 h-4 rounded-full border-2 border-current"
                style={{ backgroundColor: bg }}
              />
            </button>
            <button
              onClick={() => update({ isPinned: !note.isPinned })}
              title={t(lang, note.isPinned ? 'unpin' : 'pinToTop')}
              className={`w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/10 ${
                note.isPinned ? 'bg-black/15' : ''
              }`}
            >
              <Pin className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                if (!hasPinConfigured) {
                  onRequestSetPinAndLock(note.id);
                } else {
                  update({ isLocked: !note.isLocked });
                }
              }}
              title={t(lang, note.isLocked ? 'unlock' : 'lock')}
              className={`w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/10 ${
                note.isLocked ? 'bg-black/15' : ''
              }`}
            >
              {note.isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            </button>
            <button
              onClick={() => setShowReminder((v) => !v)}
              title={t(lang, 'reminder')}
              className={`w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/10 ${
                note.reminder?.isEnabled ? 'bg-black/15' : ''
              }`}
            >
              <Bell className="w-4 h-4" />
            </button>
            {note.folder !== 'TRASH' ? (
              <>
                <button
                  onClick={() => {
                    onArchiveToggle(note.id);
                    onClose();
                  }}
                  title={t(lang, note.folder === 'ARCHIVED' ? 'moveToNotes' : 'moveToArchive')}
                  className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/10"
                >
                  <Archive className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    onMoveToTrash(note.id);
                    onClose();
                  }}
                  title={t(lang, 'moveToTrash')}
                  className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => {
                    onRestore(note.id);
                    onClose();
                  }}
                  title={t(lang, 'restore')}
                  className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/10"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    onDeleteForever(note.id);
                    onClose();
                  }}
                  title={t(lang, 'deleteForever')}
                  className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Inline Color Picker Bar */}
        {showColors && (
          <div className="px-5 py-3 flex items-center gap-2 flex-wrap border-b border-black/10 dark:border-white/10 shrink-0">
            {NOTE_COLORS.map((c) => (
              <button
                key={c.key}
                onClick={() => {
                  update({ colorKey: c.key });
                  setShowColors(false);
                }}
                title={lang === 'el' ? c.labelEl : c.labelEn}
                className={`w-7 h-7 rounded-full flex items-center justify-center border-2 transition-transform hover:scale-110 ${
                  note.colorKey === c.key ? 'border-current scale-110' : 'border-black/20'
                }`}
                style={{ backgroundColor: c.header }}
              >
                {note.colorKey === c.key && <Check className="w-3.5 h-3.5 text-[#1C1B18]" />}
              </button>
            ))}
          </div>
        )}

        {/* Inline Reminder Bar */}
        {showReminder && (
          <div className="px-5 py-3.5 border-b border-black/10 dark:border-white/10 bg-black/5 flex flex-wrap items-center gap-3 shrink-0">
            <input
              type="datetime-local"
              value={remDateStr}
              onChange={(e) => setRemDateStr(e.target.value)}
              disabled={remAllDay}
              className="px-2.5 py-1.5 text-xs rounded-lg bg-white/80 dark:bg-black/30 text-[#1C1B18] dark:text-[#EDEBE6] border border-black/15 disabled:opacity-50"
            />
            <label className="inline-flex items-center gap-1.5 text-xs font-medium">
              <input
                type="checkbox"
                checked={remAllDay}
                onChange={(e) => setRemAllDay(e.target.checked)}
              />
              {t(lang, 'allDay')}
            </label>
            <select
              value={remRepeat}
              onChange={(e) => setRemRepeat(e.target.value as RepeatMode)}
              className="px-2.5 py-1.5 text-xs rounded-lg bg-white/80 dark:bg-black/30 text-[#1C1B18] dark:text-[#EDEBE6] border border-black/15"
            >
              <option value="NONE">{t(lang, 'repeatNone')}</option>
              <option value="DAILY">{t(lang, 'repeatDaily')}</option>
              <option value="WEEKLY">{t(lang, 'repeatWeekly')}</option>
              <option value="MONTHLY">{t(lang, 'repeatMonthly')}</option>
              <option value="YEARLY">{t(lang, 'repeatYearly')}</option>
            </select>
            <div className="flex items-center gap-2 ml-auto">
              {note.reminder && (
                <button
                  onClick={() => {
                    update({ reminder: null });
                    setShowReminder(false);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg hover:bg-black/10"
                >
                  {t(lang, 'removeReminder')}
                </button>
              )}
              <button
                onClick={() => {
                  const ms = new Date(remDateStr).getTime();
                  update({
                    reminder: {
                      triggerAtMillis: Number.isFinite(ms) ? ms : Date.now() + 3600_000,
                      isAllDay: remAllDay,
                      repeatMode: remRepeat,
                      isEnabled: true,
                    },
                  });
                  setShowReminder(false);
                  onToast(t(lang, 'reminderScheduled'));
                }}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#1C1B18] text-white dark:bg-white dark:text-[#1C1B18]"
              >
                {t(lang, 'save')}
              </button>
            </div>
          </div>
        )}

        {/* Title & Secondary Controls */}
        <div className="px-6 pt-5 pb-3 border-b border-black/10 dark:border-white/10 shrink-0 space-y-3">
          <input
            type="text"
            value={note.title}
            onChange={(e) => update({ title: e.target.value })}
            placeholder={t(lang, 'titlePlaceholder')}
            className={`w-full bg-transparent ${typo.editorTitle} ${typo.weightTitle} focus:outline-none placeholder:opacity-45 ${
              allChecklistDone ? 'line-through opacity-75' : ''
            }`}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-3 flex-wrap">
              {note.type === 'TEXT' ? (
                <>
                  <button
                    onClick={handlePastePlain}
                    className="inline-flex items-center gap-1.5 font-semibold opacity-80 hover:opacity-100"
                  >
                    <ClipboardPaste className="w-3.5 h-3.5" />
                    {t(lang, 'pastePlain')}
                  </button>
                  <button
                    onClick={() => setTextReadMode((v) => !v)}
                    className="inline-flex items-center gap-1.5 font-semibold opacity-80 hover:opacity-100"
                  >
                    {textReadMode ? <Pencil className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    {t(lang, textReadMode ? 'editMode' : 'readLinks')}
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setChecklistEditMode((v) => !v)}
                  className="inline-flex items-center gap-1.5 font-semibold opacity-80 hover:opacity-100"
                >
                  {checklistEditMode ? <Check className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                  {t(lang, checklistEditMode ? 'doneEditing' : 'editList')}
                </button>
              )}

              <label className="inline-flex items-center gap-1.5 opacity-80">
                <Calendar className="w-3.5 h-3.5" />
                <input
                  type="date"
                  value={note.calendarDate ?? ''}
                  onChange={(e) => update({ calendarDate: e.target.value || null })}
                  className="bg-transparent text-xs focus:outline-none tabular-nums"
                />
              </label>
            </div>

            <span className="opacity-65 tabular-nums">{t(lang, 'autoSaved')}</span>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {note.type === 'TEXT' ? (
            <div className={`min-h-full px-6 py-4 ${typo.paperScale} ${isDarkSurface ? 'lined-paper-dark' : 'lined-paper-light'}`}>
              {textReadMode ? (
                <div className={`whitespace-pre-wrap ${typo.editorBody} ${typo.weightBody} font-serif`}>
                  {note.content ? renderInteractiveContent(note.content) : <span className="opacity-45">{t(lang, 'textPlaceholder')}</span>}
                </div>
              ) : (
                <textarea
                  value={note.content}
                  onChange={(e) => update({ content: e.target.value })}
                  placeholder={t(lang, 'textPlaceholder')}
                  className={`w-full min-h-[52vh] bg-transparent resize-none focus:outline-none ${typo.editorBody} ${typo.weightBody} placeholder:opacity-45 font-serif`}
                />
              )}
              <p className="mt-4 text-xs opacity-60">{t(lang, 'wikiHint')}</p>
            </div>
          ) : (
            <div className="p-6 space-y-3">
              {checklistEditMode && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addChecklistItem();
                  }}
                  className="flex items-center gap-2 pb-2"
                >
                  <input
                    type="text"
                    value={newItemText}
                    onChange={(e) => setNewItemText(e.target.value)}
                    placeholder={t(lang, 'addItemPlaceholder')}
                    className="flex-1 h-11 px-3.5 rounded-xl bg-black/5 dark:bg-white/10 text-sm focus:outline-none placeholder:opacity-50"
                  />
                  <button
                    type="submit"
                    className="h-11 px-4 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 bg-[#1C1B18] text-white dark:bg-white dark:text-[#1C1B18]"
                  >
                    <Plus className="w-4 h-4" />
                    {t(lang, 'add')}
                  </button>
                </form>
              )}

              {note.items.length === 0 ? (
                <div className="py-10 text-center text-sm opacity-60">
                  {t(lang, 'emptyChecklist')}
                </div>
              ) : (
                <ul className="divide-y divide-black/10 dark:divide-white/10">
                  {note.items.map((item, idx) => (
                    <li
                      key={item.id}
                      draggable={checklistEditMode}
                      onDragStart={() => setDragIdx(idx)}
                      onDragOver={(e) => {
                        if (checklistEditMode) e.preventDefault();
                      }}
                      onDrop={() => {
                        if (dragIdx !== null && dragIdx !== idx) {
                          moveItem(dragIdx, idx);
                        }
                        setDragIdx(null);
                      }}
                      className={`flex items-center gap-3 py-3 ${
                        dragIdx === idx ? 'opacity-40' : ''
                      }`}
                    >
                      {checklistEditMode && (
                        <GripVertical className="w-4 h-4 opacity-45 cursor-grab shrink-0" />
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (!checklistEditMode) {
                            const updated = note.items.map((it) =>
                              it.id === item.id ? { ...it, isChecked: !it.isChecked } : it
                            );
                            update({ items: updated });
                          }
                        }}
                        className={`flex-1 flex items-center gap-3 text-left ${
                          checklistEditMode ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                            item.isChecked
                              ? 'bg-current border-current'
                              : 'border-current opacity-55'
                          }`}
                        >
                          {item.isChecked && (
                            <Check
                              className="w-3.5 h-3.5"
                              style={{ color: bg }}
                            />
                          )}
                        </span>
                        <span
                          className={`${typo.checklistItem} ${typo.weightBody} ${
                            item.isChecked ? 'line-through opacity-55' : ''
                          }`}
                        >
                          {item.text}
                        </span>
                      </button>

                      {checklistEditMode && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => moveItem(idx, idx - 1)}
                            disabled={idx === 0}
                            aria-label="Move up"
                            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/10 disabled:opacity-25"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => moveItem(idx, idx + 1)}
                            disabled={idx === note.items.length - 1}
                            aria-label="Move down"
                            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/10 disabled:opacity-25"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() =>
                              update({ items: note.items.filter((it) => it.id !== item.id) })
                            }
                            aria-label="Delete item"
                            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Plain-text paste modal fallback */}
      {showPasteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1E1E1B] text-[#1C1B18] dark:text-[#EDEBE6] p-5 shadow-xl space-y-3">
            <p className="text-sm font-semibold">{t(lang, 'pasteModalPrompt')}</p>
            <textarea
              autoFocus
              rows={5}
              value={pasteBuffer}
              onChange={(e) => setPasteBuffer(e.target.value)}
              className="w-full p-3 rounded-xl bg-[#F5F4F0] dark:bg-[#121210] border border-black/10 dark:border-white/10 text-sm focus:outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowPasteModal(false)}
                className="px-4 py-2 text-xs font-semibold rounded-lg hover:bg-black/5"
              >
                {t(lang, 'cancel')}
              </button>
              <button
                onClick={() => {
                  const stripped = pasteBuffer.replace(/\r\n/g, '\n');
                  update({ content: note.content ? `${note.content}\n${stripped}` : stripped });
                  setShowPasteModal(false);
                  onToast(t(lang, 'pastedPlain'));
                }}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#1C1B18] text-white dark:bg-[#EDEBE6] dark:text-[#121210]"
              >
                {t(lang, 'insertPlain')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
