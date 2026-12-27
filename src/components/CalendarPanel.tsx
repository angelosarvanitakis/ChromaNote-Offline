import { useMemo, useState } from 'react';
import { Bell, ChevronLeft, ChevronRight, ListChecks, Lock, Plus } from 'lucide-react';
import { getColorDef, LanguageCode, NoteRecord, NoteType, ThemeMode } from '../types';
import { t } from '../i18n';

interface CalendarPanelProps {
  notes: NoteRecord[];
  lang: LanguageCode;
  theme: ThemeMode;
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
  onOpenNote,
  onCreateForDate,
}: CalendarPanelProps) {
  const [cursor, setCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedIso, setSelectedIso] = useState(() => toIso(new Date()));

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
    for (let i = 0; i < offset; i++) arr.push({ date: null, iso: `empty-${i}` });
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(year, month, d);
      arr.push({ date: dt, iso: toIso(dt) });
    }
    return arr;
  }, [cursor]);

  const selectedNotes = notesByDate.get(selectedIso) ?? [];
  const todayIso = toIso(new Date());

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      <div className="lg:col-span-7 bg-white dark:bg-[#1C1C19] rounded-2xl border border-black/8 dark:border-white/10 p-6">
        <div className="flex items-center justify-between mb-5">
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

        <div className="grid grid-cols-7 gap-1 mb-2">
          {weekdays.map((w) => (
            <div
              key={w}
              className="text-center text-xs font-medium text-[#636159] dark:text-[#A3A096] py-1.5"
            >
              {w}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {cells.map((cell) => {
            if (!cell.date) return <div key={cell.iso} className="h-14" />;
            const linked = notesByDate.get(cell.iso) ?? [];
            const isSelected = cell.iso === selectedIso;
            const isToday = cell.iso === todayIso;
            return (
              <button
                key={cell.iso}
                onClick={() => setSelectedIso(cell.iso)}
                className={`h-14 rounded-xl flex flex-col items-center justify-start pt-2 transition-colors border ${
                  isSelected
                    ? 'bg-[#1C1B18] text-white dark:bg-[#EDEBE6] dark:text-[#121210] border-transparent'
                    : isToday
                    ? 'border-amber-500/60 bg-amber-500/10 text-[#1C1B18] dark:text-[#EDEBE6]'
                    : 'border-transparent hover:bg-black/5 dark:hover:bg-white/5 text-[#1C1B18] dark:text-[#EDEBE6]'
                }`}
              >
                <span className="text-sm font-semibold tabular-nums leading-none">
                  {cell.date.getDate()}
                </span>
                {linked.length > 0 && (
                  <div className="flex items-center gap-1 mt-2">
                    {linked.slice(0, 3).map((n) => (
                      <span
                        key={n.id}
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: getColorDef(n.colorKey).header }}
                      />
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-bold text-[#1C1B18] dark:text-[#EDEBE6] tabular-nums">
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
          <div className="rounded-2xl border border-dashed border-black/15 dark:border-white/15 p-8 text-center text-sm text-[#636159] dark:text-[#A3A096]">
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
                      <span className={`font-bold text-sm truncate ${allDone ? 'line-through opacity-75' : ''}`}>
                        {note.title || t(lang, 'untitled')}
                      </span>
                      <div className="flex items-center gap-1.5 opacity-70 shrink-0">
                        {note.isLocked && <Lock className="w-3.5 h-3.5" />}
                        {note.reminder?.isEnabled && <Bell className="w-3.5 h-3.5" />}
                      </div>
                    </div>
                    <p className="text-xs opacity-75 mt-1 truncate">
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
