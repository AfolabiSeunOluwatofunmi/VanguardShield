'use client';

import { useEffect } from 'react';

export default function SecurityEnforcer() {
  useEffect(() => {
    // 1. Disable Right-Click Context Menu
    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      alert('VanguardShield DRM: Right-click context menus are disabled for intellectual property protection.');
    };

    // 2. Disable DevTools and Capture Shortcuts (F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+U, PrintScreen, Ctrl+S)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'F12' ||
        (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'J' || e.key === 'C')) ||
        (e.ctrlKey && (e.key === 'u' || e.key === 's' || e.key === 'p')) ||
        e.key === 'PrintScreen'
      ) {
        e.preventDefault();
        e.stopPropagation();
        alert('VanguardShield Security Enforcer: Developer tools, printing, and screenshots are restricted.');
      }
    };

    // 3. Detect Screenshot / Screen Recording Attempts (Visibility & Blur tracking)
    const handleVisibilityChange = () => {
      if (document.hidden) {
        console.warn('VanguardShield Telemetry: Screen focus lost. Potential screen recording detected.');
      }
    };

    document.addEventListener('contextmenu', handleContextMenu);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return null; // Runs silently in the background enforcing security rules
}