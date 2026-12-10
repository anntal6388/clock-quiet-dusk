import React from 'react';
import { createRoot } from 'react-dom/client';
import { PhotoRipple } from './PhotoRipple';

const host = document.getElementById('ripple-root');
if (host) {
  const root = createRoot(host);
  let shown = false;
  const sync = () => {
    const next = document.documentElement.dataset.clock === 'standard' && document.documentElement.dataset.background === 'photo';
    if (next === shown) return;
    shown = next;
    root.render(next ? <PhotoRipple src="ripple/quiet-sweep-background.jpg" /> : null);
  };
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['data-clock','data-background'] });
  sync();
}
