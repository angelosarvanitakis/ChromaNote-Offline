import { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { LanguageCode } from '../types';
import { t } from '../i18n';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: LanguageCode;
  fallback?: React.ReactNode;
}

export function PWAInstallButton({ lang, fallback = null }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return <>{fallback}</>;
  }

  if (isInstallable) {
    return (
      <button
        onClick={install}
        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1C1B18] text-white dark:bg-[#EDEBE6] dark:text-[#121210] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" />
        {t(lang, 'installApp')}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1C1B18] text-white dark:bg-[#EDEBE6] dark:text-[#121210] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Share className="w-3.5 h-3.5" />
          {t(lang, 'installApp')}
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1E1E1B] border border-black/10 dark:border-white/10 p-6 shadow-xl">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-[#1C1B18] dark:text-[#EDEBE6]">
                  {t(lang, 'iosGuideTitle')}
                </h3>
                <button
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t(lang, 'close')}
                  className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 text-[#636159] dark:text-[#A3A096]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="space-y-2 text-sm text-[#636159] dark:text-[#A3A096] list-decimal list-inside leading-relaxed">
                <li>{t(lang, 'iosGuideStep1')}</li>
                <li>{t(lang, 'iosGuideStep2')}</li>
              </ol>
              <button
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full py-2.5 text-xs font-semibold rounded-lg bg-[#1C1B18] text-white dark:bg-[#EDEBE6] dark:text-[#121210] hover:opacity-90"
              >
                {t(lang, 'close')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return <>{fallback}</>;
}
