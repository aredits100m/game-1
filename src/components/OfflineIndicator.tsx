import React from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 bg-amber-600 text-slate-950 font-semibold text-xs px-3 py-1 rounded-md shadow-lg">
      Offline Mode · Single-player & local saves remain active
    </div>
  );
};
