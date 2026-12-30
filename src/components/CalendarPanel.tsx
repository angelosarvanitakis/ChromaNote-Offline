import { useMemo, useState } from 'react';
import { Bell, ChevronLeft, ChevronRight, ListChecks, Lock, Plus } from 'lucide-react';
import {
  FontSizeMode,
  getColorDef,
  getTypographyClasses,
  LanguageCode,
  NoteRecord,
  NoteType,
  ThemeMode,
} from '../types';
import { t } from '../i18n';

interface CalendarPanelProps {
  notes: NoteRecord[];
  lang: LanguageCode;
  theme: ThemeMode;
  fontSize: FontSizeMode;
  boldText: boolean;
  onOpenNote: (note: NoteRecord) => void;
  onCreateForDate: (dateIso: string, type: NoteType) => void;
}

function toIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function CalendarPanel({
  notes,
  lang,
  theme,
  fontSize,
  boldText,
  onOpenNote,
  onCreateForDate,
}: CalendarPanelProps) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedIso, setSelectedIso] = useState(() => toIso(new Date()));

  const typo = getTypographyClasses(fontSize, boldText);
  const locale = lang === 'el' ? 'el-GR' : 'en-US';
  const monthLabel = cursor.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
  const weekdays = useMemo(() => {
    const base = new Date(2024, 0, 1); // Monday
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      return d.toLocaleDateString(locale, { weekday: 'short' });
    });
  }, [locale]);

  const activeNotes = useMemo(
    () => notes.filter((n) => n.folder === 'ACTIVE'),
    [notes]
  );

  const notesByDate = useMemo(() => {
    const map = new Map<string, NoteRecord[]>();
    for (const n of activeNotes) {
      const keys = new Set<string>();
      if (n.calendarDate) keys.add(n.calendarDate);
      if (n.reminder?.isEnabled) {
        keys.add(toIso(new Date(n.reminder.triggerAtMillis)));
      }
      keys.forEach((k) => {
        const list = map.get(k) ?? [];
        list.push(n);
        map.set(k, list);
      });
    }
    return map;
  }, [activeNotes]);

  const cells = useMemo(() => {
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const firstDay = new Date(year, month, 1);
    const offset = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const arr: Array<{ date: Date | null; iso: string }> = [];
    for (let i = 0; i < offset; i++) arr.push({ date: null, iso: `lead-${i}` });
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d);
      arr.push({ date: dt, iso: toIso(dt) });
    }
    // Pad trailing cells so the final 7-column row has complete grid borders
    const remainder = arr.length % 7;
    if (remainder !== 0) {
      for (let i = 0; i < 7 - remainder; i++) {
        arr.push({ date: null, iso: `trail-${i}` });
      }
    }
    return arr;
  }, [cursor]);

  const selectedNotes = notesByDate.get(selectedIso) ?? [];
  const todayIso = toIso(new Date());

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Classic ColorNote-Style Full-Bordered Monthly Calendar Grid */}
      <div className="lg:col-span-8 bg-white dark:bg-[#1C1C19] rounded-2xl border border-black/15 dark:border-white/15 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-black/15 dark:border-white/15">
          <h2 className="text-lg font-bold capitalize text-[#1C1B18] dark:text-[#EDEBE6]">
            {monthLabel}
          </h2>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              aria-label="Previous month"
              className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              aria-label="Next month"
              className="w-10 h-10 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Weekday header row with vertical column dividers */}
        <div className="grid grid-cols-7 bg-[#F5F4F0] dark:bg-[#151512] border-b border-black/15 dark:border-white/15">
          {weekdays.map((w, idx) => (
            <div
              key={w}
              className={`text-center text-xs font-semibold text-[#636159] dark:text-[#A3A096] py-2 ${
                idx < 6 ? 'border-r border-black/12 dark:border-white/12' : ''
              }`}
            >
              {w}
            </div>
          ))}
        </div>

        {/* Day grid enclosed in crisp horizontal and vertical borders */}
        <div className="grid grid-cols-7">
          {cells.map((cell, idx) => {
            const colIdx = idx % 7;
            const isLastCol = colIdx === 6;
            const isLastRow = idx >= cells.length - 7;
            const borderClasses = `${!isLastCol ? 'border-r' : ''} ${!isLastRow ? 'border-b' : ''} border-black/15 dark:border-white/15`;

            if (!cell.date) {
              return (
                <div
                  key={cell.iso}
                  className={`min-h-[82px] sm:min-h-[96px] bg-black/[0.025] dark:bg-white/[0.02] ${borderClasses}`}
                />
              );
            }

            const linked = notesByDate.get(cell.iso) ?? [];
            const isSelected = cell.iso === selectedIso;
            const isToday = cell.iso === todayIso;
            const isWeekend = colIdx === 5 || colIdx === 6;

            return (
              <button
                key={cell.iso}
                onClick={() => setSelectedIso(cell.iso)}
                className={`min-h-[82px] sm:min-h-[96px] p-1.5 sm:p-2 flex flex-col items-stretch justify-start text-left transition-colors ${borderClasses} ${
                  isSelected
                    ? 'bg-amber-500/18 dark:bg-amber-400/18 ring-2 ring-inset ring-[#1C1B18] dark:ring-[#E8C840]'
                    : isToday
                    ? 'bg-amber-500/10 dark:bg-amber-400/10 hover:bg-amber-500/15'
                    : isWeekend
                    ? 'bg-black/[0.02] dark:bg-white/[0.02] hover:bg-black/5 dark:hover:bg-white/5'
                    : 'hover:bg-black/[0.03] dark:hover:bg-white/[0.04]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span
                    className={`${typo.calDayNum} tabular-nums leading-none ${
                      isToday
                        ? 'font-extrabold text-amber-800 dark:text-amber-300'
                        : boldText
                        ? 'font-extrabold text-[#1C1B18] dark:text-[#EDEBE6]'
                        : 'font-semibold text-[#1C1B18] dark:text-[#EDEBE6]'
                    }`}
                  >
                    {cell.date.getDate()}
                  </span>
                  {linked.length > 2 && (
                    <span className="text-[10px] font-semibold text-[#636159] dark:text-[#A3A096] tabular-nums">
                      +{linked.length - 2}
                    </span>
                  )}
                </div>

                {linked.length > 0 && (
                  <div className="space-y-1 w-full overflow-hidden">
                    {linked.slice(0, 2).map((n) => {
                      const nc = getColorDef(n.colorKey);
                      const isDarkNote = theme === 'dark' || n.colorKey === 'black';
                      const entryBg = theme === 'dark' ? nc.bgDark : nc.bgLight;
                      const entryFg = isDarkNote ? nc.textDark : nc.textLight;
                      return (
                        <div
                          key={n.id}
                          className={`px-1.5 py-0.5 rounded-[3px] truncate ${typo.calEntry} ${
                            boldText ? 'font-bold' : 'font-medium'
                          } leading-tight`}
                          style={{
                            backgroundColor: entryBg,
                            color: entryFg,
                            boxShadow: `inset 3px 0 0 ${nc.header}`,
                          }}
                        >
                          {n.isLocked ? '•••' : n.title || t(lang, 'untitled')}
                        </div>
                      );
                    })}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Date Notes Sidebar */}
      <div className="lg:col-span-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className={`${typo.cardTitleGrid} ${typo.weightTitle} text-[#1C1B18] dark:text-[#EDEBE6] tabular-nums`}>
            {t(lang, 'notesForDate', { date: selectedIso })}
          </h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => onCreateForDate(selectedIso, 'TEXT')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#1C1B18] text-white dark:bg-[#EDEBE6] dark:text-[#121210] hover:opacity-90 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              {t(lang, 'textNote')}
            </button>
            <button
              onClick={() => onCreateForDate(selectedIso, 'CHECKLIST')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-[#1C1C19] border border-black/10 dark:border-white/10 text-[#1C1B18] dark:text-[#EDEBE6] hover:bg-black/5 whitespace-nowrap"
            >
              <ListChecks className="w-3.5 h-3.5" />
              {t(lang, 'checklist')}
            </button>
          </div>
        </div>

        {selectedNotes.length === 0 ? (
          <div className={`rounded-2xl border border-dashed border-black/15 dark:border-white/15 p-8 text-center ${typo.cardBody} ${typo.weightBody} text-[#636159] dark:text-[#A3A096]`}>
            {t(lang, 'noNotesForDate')}
          </div>
        ) : (
          <div className="space-y-3">
            {selectedNotes.map((note) => {
              const color = getColorDef(note.colorKey);
              const isDarkSurface = theme === 'dark' || note.colorKey === 'black';
              const bg = theme === 'dark' ? color.bgDark : color.bgLight;
              const fg = isDarkSurface ? color.textDark : color.textLight;
              const allDone =
                note.type === 'CHECKLIST' &&
                note.items.length > 0 &&
                note.items.every((i) => i.isChecked);

              return (
                <button
                  key={note.id}
                  onClick={() => onOpenNote(note)}
                  className="w-full text-left rounded-xl overflow-hidden shadow-sm hover:opacity-95 transition-opacity"
                  style={{ backgroundColor: bg, color: fg }}
                >
                  <div className="h-1.5 w-full" style={{ backgroundColor: color.header }} />
                  <div className="p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`${typo.weightTitle} ${typo.cardTitle} truncate ${allDone ? 'line-through opacity-75' : ''}`}>
                        {note.title || t(lang, 'untitled')}
                      </span>
                      <div className="flex items-center gap-1.5 opacity-70 shrink-0">
                        {note.isLocked && <Lock className="w-3.5 h-3.5" />}
                        {note.reminder?.isEnabled && <Bell className="w-3.5 h-3.5" />}
                      </div>
                    </div>
                    <p className={`${typo.cardBody} ${typo.weightBody} opacity-80 mt-1 truncate`}>
                      {note.isLocked
                        ? t(lang, 'lockedPreview')
                        : note.type === 'CHECKLIST'
                        ? t(lang, 'checklistProgress', {
                            done: note.items.filter((i) => i.isChecked).length,
                            total: note.items.length,
                          })
                        : note.content}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
