/**
 * PROTOTYPE, throw away. A floating bar that cycles the `?variant=` search
 * param. Hidden in production builds.
 */
import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useHistory, useLocation } from 'react-router-dom';

export const useVariant = <K extends string>(keys: readonly K[], fallback: K): K => {
  const location = useLocation();
  const value = new URLSearchParams(location.search).get('variant');
  return keys.includes(value as K) ? (value as K) : fallback;
};

const PrototypeSwitcher = <K extends string>({
  keys,
  current,
  names,
}: {
  keys: readonly K[];
  current: K;
  names: Record<K, string>;
}) => {
  const history = useHistory();
  const location = useLocation();

  const go = (step: number) => {
    const index = (keys.indexOf(current) + step + keys.length) % keys.length;
    const params = new URLSearchParams(location.search);
    params.set('variant', keys[index]);
    history.replace({ ...location, search: params.toString() });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement as HTMLElement | null;
      if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable))
        return;
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (import.meta.env.PROD) return null;

  const button: React.CSSProperties = {
    background: 'none',
    border: 'none',
    color: '#fff',
    fontSize: 20,
    cursor: 'pointer',
    padding: '4px 12px',
  };
  return createPortal(
    <div
      style={{
        position: 'fixed',
        bottom: 80,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        background: '#111',
        color: '#fff',
        borderRadius: 999,
        boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
        fontFamily: 'system-ui, sans-serif',
        fontSize: 13,
      }}
    >
      <button type="button" style={button} onClick={() => go(-1)}>
        ‹
      </button>
      <span style={{ whiteSpace: 'nowrap' }}>
        {current} ({names[current]})
      </span>
      <button type="button" style={button} onClick={() => go(1)}>
        ›
      </button>
    </div>,
    document.body,
  );
};

export default PrototypeSwitcher;
