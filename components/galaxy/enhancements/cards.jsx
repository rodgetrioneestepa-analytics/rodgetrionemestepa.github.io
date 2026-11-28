import { Component, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import SpotlightCard from '../react-bits/SpotlightCard/SpotlightCard';
import TiltedCard from '../react-bits/TiltedCard/TiltedCard';
import CircularGallery from '../react-bits/CircularGallery/CircularGallery';
import './cards.css';

// Move the original DOM nodes, retaining native handlers, attributes and links.
function NativeContent({ nodes, parent, className = '' }) {
  const slot = useRef(null);
  useLayoutEffect(() => {
    slot.current.append(...nodes);
    return () => parent.append(...nodes);
  }, [nodes, parent]);
  return <div ref={slot} className={className} />;
}

class CardBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

function GalleryIsland({ gallery, links, onReady, onError, dark }) {
  const wrap = useRef(null);
  const opener = useRef(null);
  const [active, setActive] = useState(0);
  const items = useRef(links.map((link, index) => ({
    image: link.href,
    text: `Screenshot ${index + 1}`,
    alt: link.querySelector('img')?.alt || `Project screenshot ${index + 1}`,
    description: link.closest('figure')?.querySelector('figcaption')?.textContent.trim() || ''
  }))).current;

  const preview = (_item, index) => {
    opener.current = document.activeElement;
    links[index]?.click();
  };
  const focusItem = index => {
    const buttons = wrap.current?.querySelectorAll('[data-gallery-list] button');
    const next = (index + items.length) % items.length;
    buttons?.[next]?.focus({ preventScroll: true });
  };
  useEffect(() => {
    const canvas = wrap.current?.querySelector('canvas');
    const lost = event => { event.preventDefault(); onError(); };
    const closed = event => {
      if (!event.target.matches?.('.project-image-dialog')) return;
      queueMicrotask(() => {
        const target = opener.current;
        if (target?.isConnected && wrap.current?.contains(target)) target.focus({ preventScroll: true });
        else wrap.current?.querySelector('.rb-gallery-preview')?.focus({ preventScroll: true });
        opener.current = null;
      });
    };
    canvas?.addEventListener('webglcontextlost', lost);
    document.addEventListener('close', closed, true);
    return () => {
      canvas?.removeEventListener('webglcontextlost', lost);
      document.removeEventListener('close', closed, true);
    };
  }, [onError]);

  return (
    <div className="rb-gallery-content" ref={wrap}>
      <div className="rb-gallery-stage">
        <CircularGallery
          items={items} bend={1.5} textColor={dark ? '#e3edff' : '#273c58'}
          borderRadius={0.025} scrollEase={0.065} itemAspect={1.8} itemSize={1.22}
          font="500 20px system-ui" wave={0} shadow={0.12} gap={0.16}
          autoScroll={0} intro={false} openOnClick={false} dpr={1}
          onItemClick={preview} onActiveChange={setActive} onReady={onReady} onError={onError}
          aria-label={gallery.dataset.galleryTitle || 'Project screenshots'} tabIndex={0}
        />
      </div>
      <div className="rb-gallery-controls" role="group" aria-label="Screenshot controls">
        <button type="button" onClick={() => focusItem(active - 1)} aria-label="Previous screenshot">Previous</button>
        <span aria-live="polite" aria-atomic="true">{active + 1} / {items.length}</span>
        <button type="button" onClick={() => focusItem(active + 1)} aria-label="Next screenshot">Next</button>
        <button type="button" className="rb-gallery-preview" onClick={() => preview(items[active], active)}>View full size</button>
      </div>
      <p className="rb-gallery-caption" aria-live="polite">{items[active].description || items[active].alt}</p>
    </div>
  );
}

export function mountCardEnhancements() {
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 900px)');
  const records = new Map();
  const failed = new WeakSet();
  let stopped = false;
  const theme = () => document.documentElement.dataset.theme === 'dark';
  const enabled = () => !document.hidden && fine.matches && !reduce.matches;

  const remove = node => {
    const record = records.get(node);
    if (!record) return;
    records.delete(node);
    record.cleanup();
  };
  const install = (node, kind, create) => {
    if (records.has(node) || failed.has(node)) return;
    let alive = true;
    const onError = () => {
      if (!alive) return;
      failed.add(node);
      queueMicrotask(() => { if (alive) remove(node); });
    };
    const record = create(onError);
    records.set(node, {
      ...record, kind,
      cleanup() { alive = false; record.cleanup(); }
    });
  };

  const spotlight = card => install(card, 'spotlight', onError => {
    const nodes = [...card.childNodes];
    const host = document.createElement('div');
    host.className = 'rb-cert-host';
    card.dataset.rbSpotlight = '';
    card.append(host);
    const root = createRoot(host, { onUncaughtError: onError });
    const render = () => root.render(
      <CardBoundary onError={onError}>
        <SpotlightCard className="rb-certificate-spotlight" theme={theme() ? 'dark' : 'light'}
          spotlightColor={theme() ? '#a8c7fa' : '#4285f4'} intensity={0.14}
          borderGlow={0.35} proximity={0} spotlightSize={240} smoothing={0.2}
          ambient={false} grain={0} flare={false}>
          <NativeContent nodes={nodes} parent={card} className="rb-certificate-content" />
        </SpotlightCard>
      </CardBoundary>
    );
    flushSync(render);
    return {
      render,
      cleanup() {
        root.unmount();
        card.append(...nodes);
        host.remove();
        delete card.dataset.rbSpotlight;
      }
    };
  });

  const tilt = link => install(link, 'tilt', onError => {
    const nodes = [...link.childNodes];
    const host = document.createElement('div');
    host.className = 'rb-tilt-host';
    link.dataset.rbTilt = '';
    link.append(host);
    const root = createRoot(host, { onUncaughtError: onError });
    flushSync(() => root.render(
      <CardBoundary onError={onError}>
        <TiltedCard className="rb-featured-tilt" containerHeight="100%" containerWidth="100%"
          imageHeight="100%" imageWidth="100%" rotateAmplitude={5} scaleOnHover={1.015}
          glare={0.16} shadow={0.12} parallax={0} intro={false} floating={false}
          gyroscope={false} flipOnClick={false} showTooltip={false} radius={0}>
          <NativeContent nodes={nodes} parent={link} className="rb-tilt-content" />
        </TiltedCard>
      </CardBoundary>
    ));
    return {
      cleanup() {
        root.unmount();
        link.append(...nodes);
        host.remove();
        delete link.dataset.rbTilt;
      }
    };
  });

  const circular = gallery => install(gallery, 'gallery', onError => {
    const track = gallery.querySelector('.gallery-track');
    const links = [...track.querySelectorAll('[data-gallery-image]')];
    const host = document.createElement('div');
    host.className = 'rb-gallery-host';
    host.style.height = `${Math.max(460, Math.min(620, track.getBoundingClientRect().height))}px`;
    track.before(host);
    const ready = () => {
      if (!host.isConnected) return;
      gallery.classList.add('rb-gallery-active');
    };
    const root = createRoot(host, { onUncaughtError: onError });
    const render = () => root.render(
      <CardBoundary onError={onError}>
        <GalleryIsland gallery={gallery} links={links} dark={theme()} onReady={ready} onError={onError} />
      </CardBoundary>
    );
    flushSync(render);
    return {
      render,
      cleanup() {
        gallery.classList.remove('rb-gallery-active');
        root.unmount();
        host.remove();
      }
    };
  });

  const scan = () => {
    if (stopped) return;
    for (const [node, record] of records) {
      if (!node.isConnected || !enabled() || (record.kind === 'gallery' && !desktop.matches)) remove(node);
    }
    if (!enabled()) return;
    document.querySelectorAll('.cert-grid > .cert-card').forEach(spotlight);
    const featured = document.querySelector('.page-home #featured .project-real-preview > a');
    if (featured) tilt(featured);
    if (desktop.matches) document.querySelectorAll('[data-project-gallery]').forEach(gallery => {
      if (gallery.querySelectorAll('[data-gallery-image]').length > 1) circular(gallery);
    });
  };
  const grids = [...document.querySelectorAll('.cert-grid, #featured')];
  const content = new MutationObserver(scan);
  grids.forEach(grid => content.observe(grid, { childList: true }));
  const appearance = new MutationObserver(() => {
    for (const record of records.values()) record.render?.();
  });
  appearance.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  fine.addEventListener('change', scan);
  reduce.addEventListener('change', scan);
  desktop.addEventListener('change', scan);
  document.addEventListener('visibilitychange', scan);
  scan();
  return () => {
    if (stopped) return;
    stopped = true;
    content.disconnect();
    appearance.disconnect();
    fine.removeEventListener('change', scan);
    reduce.removeEventListener('change', scan);
    desktop.removeEventListener('change', scan);
    document.removeEventListener('visibilitychange', scan);
    for (const node of [...records.keys()]) remove(node);
  };
}
