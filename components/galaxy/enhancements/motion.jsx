import { Component, useLayoutEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import AnimatedContent from '../react-bits/AnimatedContent/AnimatedContent';
import ScrollStack, { ScrollStackItem } from '../react-bits/ScrollStack/ScrollStack';
import SplitText from '../react-bits/SplitText/SplitText';
import './motion.css';

// These islands adopt the actual DOM nodes. Native links, delegated certificate
// actions and project data remain owned by their existing scripts.
function NativeNodes({ nodes, restore }) {
  const slot = useRef(null);
  useLayoutEffect(() => {
    slot.current.append(...nodes);
    return restore;
  }, [nodes, restore]);
  return <div ref={slot} className="rb-native-slot" />;
}

class MotionBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onError(); }
  render() { return this.state.failed ? null : this.props.children; }
}

const ownershipChanged = () => document.dispatchEvent(new CustomEvent('portfolio:motion-ownership'));
let headingPlayed = false;
const completedGroups = new WeakSet();

// Focus can arrive between pointerdown and pointerup. Settle only this visual
// wrapper; moving its DOM here would cancel the browser's pending click.
export function finishRevealInPlace(animated, motion = window) {
  if (!animated) return;
  const gsap = motion.gsap;
  try {
    (motion.ScrollTrigger?.getAll?.() || [])
      .filter(trigger => trigger.trigger === animated)
      .forEach(trigger => trigger.kill());
    const timelines = new Set();
    (gsap?.getTweensOf?.(animated) || []).forEach(tween => {
      if (tween.parent && tween.parent !== gsap.globalTimeline) timelines.add(tween.parent);
      else tween.progress?.(1);
    });
    timelines.forEach(timeline => timeline.progress(1));
    gsap?.killTweensOf?.(animated);
  } catch { /* A missing animation API must still leave the control visible. */ }
  try {
    if (!gsap?.set) throw new Error('Static reveal fallback');
    gsap.set(animated, { opacity: 1, visibility: 'visible', clearProps: 'transform,filter' });
  } catch {
    animated.style.opacity = '1';
    animated.style.visibility = 'visible';
    animated.style.removeProperty('transform');
    animated.style.removeProperty('filter');
  }
}

export function mountMotionEnhancements() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = window.matchMedia('(min-width: 861px) and (hover: hover) and (pointer: fine)');
  const groups = new Map();
  let stackCleanup = null;
  let headingCleanup = null;
  let scanFrame = 0;
  let alive = true;
  let fontsReady = !document.fonts || document.fonts.status === 'loaded';

  const mountGroup = node => {
    if (groups.has(node) || node.hasAttribute('data-rb-motion-owner') || completedGroups.has(node)) return;
    if (node.closest('[hidden]') || !node.getBoundingClientRect().height) return;
    if (node.contains(document.activeElement)) { completedGroups.add(node); return; }
    const marker = document.createComment('React Bits content position');
    const host = document.createElement('div');
    host.className = 'rb-motion-group';
    host.dataset.reactBits = 'AnimatedContent';
    host.setAttribute('data-rb-motion-owner', '');
    node.before(marker, host);
    node.setAttribute('data-rb-motion-owner', '');
    ownershipChanged();
    let root;
    let removed = false;
    const restore = () => {
      if (marker.parentNode) marker.before(node);
    };
    const cleanup = () => {
      if (removed) return;
      removed = true;
      root?.unmount();
      restore();
      host.remove();
      marker.remove();
      node.removeAttribute('data-rb-motion-owner');
      groups.delete(node);
      ownershipChanged();
    };
    cleanup.finish = () => {
      if (removed || completedGroups.has(node)) return;
      finishRevealInPlace(host.firstElementChild);
      completedGroups.add(node);
    };
    groups.set(node, cleanup);
    const fail = () => queueMicrotask(cleanup);
    try {
      root = createRoot(host, { identifierPrefix: 'portfolio-reveal-', onUncaughtError: fail });
      const nodes = [node];
      flushSync(() => root.render(
        <MotionBoundary onError={fail}>
          <AnimatedContent distance={24} duration={0.7} ease="power3.out" threshold={0.1}
            once blur={0} onComplete={() => completedGroups.add(node)}>
            <NativeNodes nodes={nodes} restore={restore} />
          </AnimatedContent>
        </MotionBoundary>
      ));
    } catch { cleanup(); }
  };

  const mountStack = () => {
    const list = document.querySelector('.page-about .steps');
    if (!list || stackCleanup || !desktop.matches || reduce.matches) return;
    const items = [...list.children].filter(node => node.tagName === 'LI');
    if (items.length < 2 || !('ResizeObserver' in window)) return;
    const marker = document.createComment('Original work steps');
    const host = document.createElement('div');
    host.className = 'rb-work-stack';
    host.dataset.reactBits = 'ScrollStack';
    host.setAttribute('data-rb-motion-owner', '');
    host.setAttribute('role', 'list');
    host.setAttribute('aria-label', 'How I work');
    list.before(marker, host);
    list.setAttribute('data-rb-motion-owner', '');
    ownershipChanged();
    list.remove();
    const contents = items.map(item => [...item.childNodes]);
    const restorers = items.map((item, index) => () => item.append(...contents[index]));
    let root;
    let removed = false;
    const cleanup = () => {
      if (removed) return;
      removed = true;
      root?.unmount();
      restorers.forEach(restore => restore());
      if (marker.parentNode) marker.before(list);
      list.removeAttribute('data-rb-motion-owner');
      host.remove();
      marker.remove();
      stackCleanup = null;
      ownershipChanged();
    };
    stackCleanup = cleanup;
    const fail = () => queueMicrotask(cleanup);
    try {
      root = createRoot(host, { identifierPrefix: 'portfolio-process-', onUncaughtError: fail });
      flushSync(() => root.render(
        <MotionBoundary onError={fail}>
          <ScrollStack useWindowScroll smoothScroll={false} snap={false}
            itemDistance={80} itemStackDistance={20} stackPosition="16%"
            itemScale={0.025} baseScale={0.94} dimAmount={0.08} holdDistance={80}>
            {items.map((item, index) => (
              <ScrollStackItem key={index} itemClassName={`rb-work-card rb-work-card-${index + 1}`}>
                <div className="rb-work-step" role="listitem" aria-posinset={index + 1} aria-setsize={items.length}>
                  <span className="rb-work-number" aria-hidden="true">{index + 1}</span>
                  <NativeNodes nodes={contents[index]} restore={restorers[index]} />
                </div>
              </ScrollStackItem>
            ))}
          </ScrollStack>
        </MotionBoundary>
      ));
    } catch { cleanup(); }
  };

  const mountHeading = () => {
    if (headingPlayed || headingCleanup || reduce.matches || !fontsReady || document.hidden || window.PortfolioIntro?.active) return;
    const heading = document.querySelector('.page-home .hero h1[data-rb-split]');
    if (!heading) return;
    // Never hide a heading later because the visitor has already scrolled away.
    if (window.scrollY > 120 || (location.hash && location.hash !== '#main')) { headingPlayed = true; return; }
    const originals = [...heading.childNodes];
    const lines = [...heading.children].map(node => node.textContent.trim()).filter(Boolean);
    if (!lines.length) return;
    const label = heading.getAttribute('aria-label');
    heading.setAttribute('aria-label', lines.join(' '));
    heading.dataset.reactBits = 'SplitText';
    headingPlayed = true;
    let root;
    let removed = false;
    const cleanup = () => {
      if (removed) return;
      removed = true;
      root?.unmount();
      heading.replaceChildren(...originals);
      if (label === null) heading.removeAttribute('aria-label');
      else heading.setAttribute('aria-label', label);
      delete heading.dataset.reactBits;
      headingCleanup = null;
    };
    headingCleanup = cleanup;
    const fail = () => queueMicrotask(cleanup);
    try {
      root = createRoot(heading, { identifierPrefix: 'portfolio-heading-', onUncaughtError: fail });
      flushSync(() => root.render(
        <MotionBoundary onError={fail}>
          {lines.map((line, index) => <SplitText key={index} tag="span" text={line}
            className="rb-split-line" textAlign="left" effect="rise" splitType="chars"
            delay={20} duration={0.7} trigger="load" hoverEffect="none" loop={false}
            from={{ opacity: 0, y: 18 }} to={{ opacity: 1, y: 0 }} />)}
        </MotionBoundary>
      ));
    } catch { cleanup(); }
  };

  const scan = () => {
    scanFrame = 0;
    if (!alive || reduce.matches || document.hidden) return;
    document.querySelectorAll('#featured, #panels .grid, #panels .cert-grid, .page-about main .cols')
      .forEach(mountGroup);
    mountStack();
    mountHeading();
  };
  const schedule = () => {
    if (!alive || scanFrame) return;
    scanFrame = requestAnimationFrame(scan);
  };
  const onMotion = () => {
    if (reduce.matches) {
      [...groups.values()].forEach(cleanup => cleanup());
      stackCleanup?.();
      headingCleanup?.();
    } else schedule();
  };
  const onDesktop = () => {
    if (!desktop.matches) stackCleanup?.();
    else schedule();
  };
  const onFocus = event => {
    // Finish a reveal before keyboard focus reaches any of its real controls.
    const group = event.target.closest?.('[data-rb-motion-owner]');
    const native = group?.matches('#featured, .grid, .cert-grid, .cols') ? group : group?.querySelector('#featured, .grid, .cert-grid, .cols');
    if (native && groups.has(native)) {
      groups.get(native).finish();
    }
  };
  const changes = new MutationObserver(schedule);
  const panels = document.getElementById('panels');
  if (panels) changes.observe(panels, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden'] });
  changes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-intro'] });
  reduce.addEventListener('change', onMotion);
  desktop.addEventListener('change', onDesktop);
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('focusin', onFocus);
  if (!fontsReady) document.fonts.ready.then(() => { if (alive) { fontsReady = true; schedule(); } });
  scan();

  return () => {
    if (!alive) return;
    alive = false;
    cancelAnimationFrame(scanFrame);
    changes.disconnect();
    reduce.removeEventListener('change', onMotion);
    desktop.removeEventListener('change', onDesktop);
    document.removeEventListener('visibilitychange', schedule);
    document.removeEventListener('focusin', onFocus);
    [...groups.values()].forEach(cleanup => cleanup());
    stackCleanup?.();
    headingCleanup?.();
  };
}
