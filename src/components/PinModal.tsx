import { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { LanguageCode } from '../types';
import { t } from '../i18n';
import { sha256Hex, verifyPinHash } from '../utils/security';

interface PinModalProps {
  mode: 'verify' | 'set';
  lang: LanguageCode;
  storedHash: string | null;
  onClose: () => void;
  onVerified?: () => void;
  onPinSet?: (hash: string) => void;
}

export function PinModal({
  mode,
  lang,
  storedHash,
  onClose,
  onVerified,
  onPinSet,
}: PinModalProps) {
  const [pin, setPin] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (mode === 'verify') {
      const ok = await verifyPinHash(pin.trim(), storedHash);
      if (ok) {
        onVerified?.();
        onClose();
      } else {
        setError(t(lang, 'wrongPin'));
      }
      return;
    }

    if (pin.trim().length < 4) {
      setError(t(lang, 'pinTooShort'));
      return;
    }
    if (pin.trim() !== confirm.trim()) {
      setError(t(lang, 'pinMismatch'));
      return;
    }
    const hash = await sha256Hex(pin.trim());
    onPinSet?.(hash);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1E1E1B] border border-black/10 dark:border-white/10 p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <Lock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <h3 className="text-base font-bold text-[#1C1B18] dark:text-[#EDEBE6]">
              {t(lang, mode === 'verify' ? 'enterPin' : 'setPin')}
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label={t(lang, 'close')}
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 text-[#636159] dark:text-[#A3A096]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'set' && (
          <p className="text-xs text-[#636159] dark:text-[#A3A096] mb-4 leading-relaxed">
            {t(lang, 'pinDesc')}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            placeholder={t(lang, 'pinPlaceholder')}
            className="w-full h-11 px-3.5 rounded-xl bg-[#F5F4F0] dark:bg-[#121210] border border-black/10 dark:border-white/10 text-sm text-[#1C1B18] dark:text-[#EDEBE6] focus:outline-none focus:ring-2 focus:ring-amber-500 tabular-nums"
          />
          {mode === 'set' && (
            <input
              type="password"
              inputMode="numeric"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={t(lang, 'confirmPinPlaceholder')}
              className="w-full h-11 px-3.5 rounded-xl bg-[#F5F4F0] dark:bg-[#121210] border border-black/10 dark:border-white/10 text-sm text-[#1C1B18] dark:text-[#EDEBE6] focus:outline-none focus:ring-2 focus:ring-amber-500 tabular-nums"
            />
          )}

          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-lg text-[#636159] dark:text-[#A3A096] hover:bg-black/5 dark:hover:bg-white/10"
            >
              {t(lang, 'cancel')}
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#1C1B18] text-white dark:bg-[#EDEBE6] dark:text-[#121210] hover:opacity-90"
            >
              {t(lang, mode === 'verify' ? 'unlock' : 'save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
