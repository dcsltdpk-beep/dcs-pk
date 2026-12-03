'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { services as defaultServices } from '@/lib/services';

const CyberServiceWheel = dynamic(() => import('./CyberServiceWheel'), {
  ssr: false,
  loading: () => (
    <div className="cyber-wheel-viewport services-dial-viewport">
      <header className="services-dial-hero">
        <span className="eyebrow">Dream Cyber Security</span>
        <h2 className="services-dial-hero-title">
          Our <em>Services</em>
        </h2>
      </header>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
          <div
            style={{
              width: '40px',
              height: '40px',
              border: '3px solid rgba(249,172,67,0.2)',
              borderTopColor: '#f9ac43',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite',
            }}
          />
          <span style={{ color: '#94a3b8', fontSize: '0.9rem', letterSpacing: '0.05em' }}>
            Loading Cyber Wheel...
          </span>
        </div>
      </div>
    </div>
  ),
});

interface LazyCyberServiceWheelProps {
  services?: any[];
}

export default function LazyCyberServiceWheel({ services: propServices }: LazyCyberServiceWheelProps) {
  const sentinelRef = useRef<HTMLElement | null>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  const count = defaultServices.length;
  const trackHeightVh = Math.max(280, 100 + (count - 1) * 32);

  useEffect(() => {
    if (shouldLoad) return;

    // Immediately load if user navigated directly to #services or #services-wheel
    if (typeof window !== 'undefined') {
      const h = window.location.hash;
      if (h === '#services' || h === '#services-wheel') {
        setShouldLoad(true);
        return;
      }
    }

    const el = sentinelRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: '700px 0px 700px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoad]);

  if (shouldLoad) {
    return <CyberServiceWheel services={propServices} />;
  }

  return (
    <section
      ref={sentinelRef}
      className="cyber-wheel-track services-dial-section"
      id="services-wheel"
      style={{
        height: `${trackHeightVh}vh`,
        position: 'relative',
        background: '#070718',
      }}
    >
      <div className="cyber-wheel-viewport services-dial-viewport">
        <header className="services-dial-hero">
          <span className="eyebrow">Dream Cyber Security</span>
          <h2 className="services-dial-hero-title">
            Our <em>Services</em>
          </h2>
        </header>
      </div>
    </section>
  );
}
