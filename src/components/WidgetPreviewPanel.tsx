import { Lock } from 'lucide-react';
import { AppSettings, getColorDef, getTypographyClasses, NoteRecord } from '../types';
import { t } from '../i18n';

interface WidgetPreviewPanelProps {
  notes: NoteRecord[];
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenNote: (note: NoteRecord) => void;
}

export function WidgetPreviewPanel({
  notes,
  settings,
  onUpdateSettings,
  onOpenNote,
}: WidgetPreviewPanelProps) {
  const lang = settings.language;
  const selectable = notes.filter((n) => n.folder !== 'TRASH');
  const selected =
    selectable.find((n) => n.id === settings.widgetNoteId) ?? selectable[0] ?? null;

  const sizeClass =
    settings.widgetSize === '1x1'
      ? 'w-28 h-28'
      : settings.widgetSize === '4x2'
      ? 'w-full max-w-md h-44'
      : 'w-56 h-56';

  const color = selected ? getColorDef(selected.colorKey) : getColorDef('yellow');
  const isDarkSurface = settings.theme === 'dark' || selected?.colorKey === 'black';
  const bg = settings.theme === 'dark' ? color.bgDark : color.bgLight;
  const fg = isDarkSurface ? color.textDark : color.textLight;
  const typo = getTypographyClasses(settings.fontSize, settings.boldText);

  const allDone =
    selected?.type === 'CHECKLIST' &&
    selected.items.length > 0 &&
    selected.items.every((i) => i.isChecked);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Configuration Card (mirrors WidgetConfigActivity) */}
      <div className="lg:col-span-5 bg-white dark:bg-[#1C1C19] rounded-2xl border border-black/8 dark:border-white/10 p-6 space-y-5">
        <div>
          <h2 className="text-lg font-bold text-[#1C1B18] dark:text-[#EDEBE6]">
            {t(lang, 'widgetTitle')}
          </h2>
          <p className="text-sm text-[#636159] dark:text-[#A3A096] mt-1.5 leading-relaxed">
            {t(lang, 'widgetDesc')}
          </p>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-[#636159] dark:text-[#A3A096]">
            {t(lang, 'widgetSizeLabel')}
          </label>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F5F4F0] dark:bg-[#121210]">
            {(['1x1', '2x2', '4x2'] as const).map((sz) => (
              <button
                key={sz}
                onClick={() => onUpdateSettings({ widgetSize: sz })}
                className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors tabular-nums ${
                  settings.widgetSize === sz
                    ? 'bg-white dark:bg-[#2A2A26] text-[#1C1B18] dark:text-[#EDEBE6] shadow-sm'
                    : 'text-[#636159] dark:text-[#A3A096]'
                }`}
              >
                {sz}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-xs font-semibold text-[#636159] dark:text-[#A3A096]">
            {t(lang, 'widgetChooseNote')}
          </label>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {selectable.map((n) => {
              const nc = getColorDef(n.colorKey);
              const active = selected?.id === n.id;
              return (
                <button
                  key={n.id}
                  onClick={() => onUpdateSettings({ widgetNoteId: n.id })}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-colors flex items-center gap-3 ${
                    active
                      ? 'border-[#1C1B18] dark:border-[#EDEBE6] bg-[#F5F4F0] dark:bg-[#2A2A26]'
                      : 'border-black/8 dark:border-white/8 hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0"
                    style={{ backgroundColor: nc.header }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate text-[#1C1B18] dark:text-[#EDEBE6]">
                      {n.title || t(lang, 'untitled')}
                    </div>
                    <div className="text-xs text-[#636159] dark:text-[#A3A096]">
                      {n.type === 'CHECKLIST' ? t(lang, 'checklist') : t(lang, 'textNote')}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <p className="text-xs text-[#636159] dark:text-[#A3A096]">{t(lang, 'widgetHint')}</p>
      </div>

      {/* Live Simulated Android Home Screen Surface */}
      <div className="lg:col-span-7 rounded-3xl bg-[#27313D] dark:bg-[#0D1117] border border-black/15 p-8 sm:p-12 min-h-[420px] flex flex-col items-center justify-center relative overflow-hidden">
        <div className="grid grid-cols-4 gap-5 w-full max-w-md mb-8 opacity-35 pointer-events-none select-none">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex flex-col items-center gap-2">
              <div className="w-12 h-12 rounded-2xl bg-white/25" />
              <div className="w-10 h-1.5 rounded bg-white/25" />
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={() => selected && onOpenNote(selected)}
          className={`${sizeClass} rounded-2xl overflow-hidden shadow-2xl text-left flex flex-col transition-transform hover:scale-[1.02] active:scale-[0.98]`}
          style={{ backgroundColor: bg, color: fg }}
        >
          <div className="h-2.5 w-full shrink-0" style={{ backgroundColor: color.header }} />
          <div className="p-3.5 flex-1 overflow-hidden flex flex-col">
            {!selected ? (
              <div className="text-xs opacity-75">{t(lang, 'widgetEmpty')}</div>
            ) : (
              <>
                <div
                  className={`${typo.weightTitle} leading-snug line-clamp-2 ${
                    settings.widgetSize === '1x1' ? 'text-xs' : typo.cardTitle
                  } ${allDone ? 'line-through opacity-75' : ''}`}
                >
                  {selected.title || t(lang, 'untitled')}
                </div>

                {selected.isLocked ? (
                  <div className={`mt-2 flex items-center gap-1.5 ${typo.cardBody} opacity-75`}>
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{t(lang, 'lockedPreview')}</span>
                  </div>
                ) : (
                  settings.widgetSize !== '1x1' && (
                    <div className={`mt-2 ${typo.cardBody} ${typo.weightBody} opacity-85 space-y-1 overflow-hidden`}>
                      {selected.type === 'CHECKLIST' ? (
                        selected.items.slice(0, settings.widgetSize === '4x2' ? 5 : 6).map((it) => (
                          <div key={it.id} className="truncate">
                            <span className="mr-1.5">{it.isChecked ? '☑' : '☐'}</span>
                            <span className={it.isChecked ? 'line-through opacity-70' : ''}>
                              {it.text}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="whitespace-pre-line line-clamp-6 leading-relaxed">
                          {selected.content}
                        </p>
                      )}
                    </div>
                  )
                )}
              </>
            )}
          </div>
        </button>

        <div className="mt-8 text-xs text-white/65 tabular-nums">
          ChromaNote · {settings.widgetSize}
        </div>
      </div>
    </div>
  );
}
