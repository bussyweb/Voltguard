import React from 'react';
import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/usePWAInstall';
import {TranslationBundle} from '../i18n/translations';

interface OfflineIndicatorProps {
  t: TranslationBundle;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({t}) => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 md:bottom-5 left-4 right-4 md:right-auto md:max-w-md z-40 flex items-center gap-2.5 rounded-xl border border-amber-500/40 bg-[#141B24] px-4 py-3 text-xs font-medium text-amber-200 shadow-lg"
    >
      <WifiOff className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
      <span>{t.header.offlineBanner}</span>
    </div>
  );
};
