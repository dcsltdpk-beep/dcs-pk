'use client';

import { useEffect } from 'react';

interface DeferredAnalyticsProps {
  gtmId?: string;
  ga4Id?: string;
}

declare global {
  interface Window {
    dataLayer?: any[];
    gtag?: (...args: any[]) => void;
    __dcsAnalyticsLoaded?: boolean;
  }
}

export default function DeferredAnalytics({ gtmId, ga4Id }: DeferredAnalyticsProps) {
  useEffect(() => {
    if (!gtmId && !ga4Id) return;
    if (window.__dcsAnalyticsLoaded) return;

    let loaded = false;
    let fallbackTimer: ReturnType<typeof setTimeout> | null = null;
    let idleId: number | null = null;

    const events: Array<keyof WindowEventMap> = [
      'pointerdown',
      'keydown',
      'touchstart',
      'scroll',
    ];

    const cleanup = () => {
      events.forEach((ev) => window.removeEventListener(ev, trigger));
      if (fallbackTimer !== null) clearTimeout(fallbackTimer);
      if (idleId !== null && typeof (window as any).cancelIdleCallback === 'function') {
        (window as any).cancelIdleCallback(idleId);
      }
    };

    const loadScripts = () => {
      if (loaded || window.__dcsAnalyticsLoaded) return;
      loaded = true;
      window.__dcsAnalyticsLoaded = true;
      cleanup();

      window.dataLayer = window.dataLayer || [];
      function gtag(...args: any[]) {
        window.dataLayer!.push(args);
      }
      if (!window.gtag) {
        window.gtag = gtag;
      }

      if (gtmId) {
        window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
        const gtmScript = document.createElement('script');
        gtmScript.async = true;
        gtmScript.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
        document.head.appendChild(gtmScript);
      }

      if (ga4Id) {
        gtag('js', new Date());
        gtag('config', ga4Id);
        const gaScript = document.createElement('script');
        gaScript.async = true;
        gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`;
        document.head.appendChild(gaScript);
      }
    };

    function trigger() {
      loadScripts();
    }

    events.forEach((ev) => window.addEventListener(ev, trigger, { passive: true, once: true }));

    // Fallback load well past initial TTI/TBT window for zero-interaction sessions
    const scheduleFallback = () => {
      fallbackTimer = setTimeout(() => {
        if (typeof (window as any).requestIdleCallback === 'function') {
          idleId = (window as any).requestIdleCallback(loadScripts, { timeout: 2000 });
        } else {
          loadScripts();
        }
      }, 6500);
    };

    if (document.readyState === 'complete') {
      scheduleFallback();
    } else {
      window.addEventListener('load', scheduleFallback, { once: true });
    }

    return () => {
      cleanup();
      window.removeEventListener('load', scheduleFallback);
    };
  }, [gtmId, ga4Id]);

  return null;
}
