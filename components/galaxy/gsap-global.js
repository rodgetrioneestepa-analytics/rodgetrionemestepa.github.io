// React Bits and the static site share the locally hosted GSAP instance.
const gsap = window.gsap;
if (!gsap) throw new Error('The portfolio GSAP runtime must load before React Bits.');
export { gsap };
export default gsap;
