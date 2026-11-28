/* Pause only the contact scene while its section is outside the viewport. */
(() => {
  const scene = document.querySelector('.contact-solar');
  if (!scene || typeof IntersectionObserver !== 'function') return;

  let observing = false;
  const observer = new IntersectionObserver(([entry]) => {
    if (observing && entry) scene.classList.toggle('contact-outside-view', !entry.isIntersecting);
  }, { rootMargin: '40px' });

  const resume = () => {
    if (observing) return;
    observing = true;
    scene.classList.add('contact-outside-view');
    observer.observe(scene);
  };
  const suspend = event => {
    observing = false;
    observer.disconnect();
    observer.takeRecords();
    scene.classList.add('contact-outside-view');
    if (event.persisted) return;
    window.removeEventListener('pageshow', resume);
    window.removeEventListener('pagehide', suspend);
  };

  window.addEventListener('pageshow', resume);
  window.addEventListener('pagehide', suspend);
  resume();
})();
