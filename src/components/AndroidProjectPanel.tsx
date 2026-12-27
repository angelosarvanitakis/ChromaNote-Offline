import { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { LanguageCode } from '../types';
import { t } from '../i18n';
import { downloadAndroidProjectZip, getAndroidProjectFiles } from '../utils/androidProject';

interface AndroidProjectPanelProps {
  lang: LanguageCode;
  onToast: (msg: string) => void;
}

export function AndroidProjectPanel({ lang, onToast }: AndroidProjectPanelProps) {
  const files = useMemo(() => getAndroidProjectFiles(), []);
  const [selectedPath, setSelectedPath] = useState(
    () =>
      files.find((f) => f.path.endsWith('AndroidManifest.xml'))?.path ??
      files[0]?.path ??
      ''
  );
  const [filterText, setFilterText] = useState('');
  const [copied, setCopied] = useState(false);

  const filtered = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return files;
    return files.filter((f) => f.path.toLowerCase().includes(q));
  }, [files, filterText]);

  const activeFile = files.find((f) => f.path === selectedPath) ?? filtered[0] ?? files[0];

  const handleCopy = async () => {
    if (!activeFile) return;
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    onToast(t(lang, 'copied'));
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="text-xl font-bold text-[#1C1B18] dark:text-[#EDEBE6]">
            {t(lang, 'androidTitle')}
          </h2>
          <p className="text-sm text-[#636159] dark:text-[#A3A096] mt-1.5 leading-relaxed">
            {t(lang, 'androidDesc')}
          </p>
        </div>
        <button
          onClick={downloadAndroidProjectZip}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-[#1C1B18] text-white dark:bg-[#EDEBE6] dark:text-[#121210] hover:opacity-90 shrink-0 whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          {t(lang, 'downloadZip')}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#1C1C19] overflow-hidden min-h-[540px]">
        {/* File List Sidebar */}
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-black/8 dark:border-white/10 flex flex-col max-h-[320px] lg:max-h-[620px]">
          <div className="p-3 border-b border-black/8 dark:border-white/10">
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={`${t(lang, 'filesCount', { count: files.length })}…`}
              className="w-full h-9 px-3 rounded-lg bg-[#F5F4F0] dark:bg-[#121210] text-xs text-[#1C1B18] dark:text-[#EDEBE6] focus:outline-none"
            />
          </div>
          <div className="overflow-y-auto flex-1 divide-y divide-black/4 dark:divide-white/5">
            {filtered.map((f) => {
              const isSelected = activeFile?.path === f.path;
              const shortName = f.path.split('/').pop() ?? f.path;
              const dir = f.path.includes('/')
                ? f.path.slice(0, f.path.lastIndexOf('/'))
                : '';
              return (
                <button
                  key={f.path}
                  onClick={() => setSelectedPath(f.path)}
                  className={`w-full text-left px-3.5 py-2.5 flex items-start gap-2.5 transition-colors ${
                    isSelected
                      ? 'bg-[#F5F4F0] dark:bg-[#2A2A26]'
                      : 'hover:bg-black/4 dark:hover:bg-white/5'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#636159] dark:text-[#A3A096]" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate text-[#1C1B18] dark:text-[#EDEBE6]">
                      {shortName}
                    </div>
                    {dir && (
                      <div className="text-[11px] truncate text-[#636159] dark:text-[#A3A096] font-mono">
                        {dir}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Code Viewer */}
        <div className="lg:col-span-8 flex flex-col max-h-[620px]">
          <div className="px-4 py-3 border-b border-black/8 dark:border-white/10 flex items-center justify-between gap-3 bg-[#FAF9F6] dark:bg-[#171714]">
            <div className="min-w-0">
              <div className="text-xs font-mono font-medium truncate text-[#1C1B18] dark:text-[#EDEBE6]">
                {activeFile?.path}
              </div>
              <div className="text-[11px] text-[#636159] dark:text-[#A3A096] tabular-nums">
                {activeFile ? `${(activeFile.sizeBytes / 1024).toFixed(1)} KB` : ''}
              </div>
            </div>
            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-[#2A2A26] border border-black/10 dark:border-white/10 text-[#1C1B18] dark:text-[#EDEBE6] hover:opacity-85 shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {t(lang, copied ? 'copied' : 'copyFile')}
            </button>
          </div>
          <pre className="flex-1 overflow-auto p-4 text-xs leading-relaxed font-mono text-[#1C1B18] dark:text-[#E5E3DD] bg-[#FAF9F6] dark:bg-[#141411]">
            <code>{activeFile?.content}</code>
          </pre>
        </div>
      </div>
    </div>
  );
}
