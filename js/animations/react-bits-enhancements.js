// Progressive islands leave the static portfolio usable if the bundle is unavailable.
let generation = 0;
let suspended = false;
let destroyed = false;
let loading = false;
let dispose = null;
let modulePromise;

const stop = () => {
  generation += 1;
  loading = false;
  dispose?.();
  dispose = null;
};
const start = () => {
  if (destroyed || suspended || loading || dispose) return;
  loading = true;
  const token = ++generation;
  modulePromise ??= import('../../assets/galaxy/enhancements.js?v=react-bits-20261128');
  modulePromise.then(module => {
    if (token !== generation || destroyed || suspended) return;
    const cleanups = [];
    try {
      cleanups.push(module.mountMotionEnhancements());
      cleanups.push(module.mountCardEnhancements());
      dispose = () => cleanups.reverse().forEach(cleanup => cleanup?.());
    } catch (error) {
      cleanups.reverse().forEach(cleanup => cleanup?.());
      console.warn('Portfolio enhancements kept their static fallback.', error);
    }
    loading = false;
  }).catch(() => { if (token === generation) loading = false; });
};
const onShow = () => { suspended = false; start(); };
const onHide = event => {
  suspended = true;
  stop();
  if (!event.persisted) {
    destroyed = true;
    window.removeEventListener('pageshow', onShow);
    window.removeEventListener('pagehide', onHide);
  }
};
window.addEventListener('pageshow', onShow);
window.addEventListener('pagehide', onHide);
start();
