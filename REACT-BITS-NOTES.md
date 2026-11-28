# Solar System and React Bits integration

The portfolio remains a static HTML/CSS/JavaScript website. Small React islands enhance existing content without replacing the duck, audio, project data, certificate data, native dialogs or navigation.

## Solar System

Update: the decorative contact Sun, planets, orbital paths and local star effects were removed at the owner's request. The existing social logos, links and their independent hover/focus behavior remain. The following paragraph records the earlier implementation.

The former contact decoration had orbit outlines without a distinct Sun and planetary system. Its responsive rule also froze the social-link orbits below 1,200px. The contact section now has a glowing Sun, four slow decorative planetary revolutions, orbital paths, twinkling stars and an occasional meteor in dark mode. Desktop social links orbit independently and pause individually on hover or keyboard focus. Narrow layouts keep their contact targets stationary.

The existing daytime scenery remains. Decorative layers use `pointer-events:none` below the text and real links. An Intersection Observer suspends the contact scene offscreen; wallpaper suspension and reduced motion also stop its animations. No JavaScript rendering loop was added.

## Components and source

Exact JS-CSS source files were fetched from the official React Bits registry:

- [AnimatedContent](https://reactbits.dev/r/AnimatedContent-JS-CSS.json): real project/certificate groups and selected About content.
- [SpotlightCard](https://reactbits.dev/r/SpotlightCard-JS-CSS.json): existing certificate cards, with theme-aware subtle lighting.
- [ScrollStack](https://reactbits.dev/r/ScrollStack-JS-CSS.json): the three existing About process steps, using native page scrolling.
- [TiltedCard](https://reactbits.dev/r/TiltedCard-JS-CSS.json): one Home project preview, limited to a small pointer tilt.
- [CircularGallery](https://reactbits.dev/r/CircularGallery-JS-CSS.json): METRICAST and JRU screenshot collections, retaining the native full-size dialog.
- [SplitText](https://reactbits.dev/r/SplitText-JS-CSS.json): the original Home heading, once after the intro.

Downloaded sources are retained verbatim under `components/galaxy/react-bits/`. The documented, guarded build adapter for CircularGallery preserves complete screenshot proportions, normal vertical scrolling, keyboard dialog activation and texture cleanup. Mobile, coarse-pointer, reduced-motion and unsupported WebGL cases retain simpler native content where appropriate. Single-image projects retain their original image presentation.

## Build and ownership

From `components/galaxy/`, run `pnpm install --frozen-lockfile` then `pnpm run build`. Commit the generated files in `assets/galaxy/` with the source changes; no server-side build is needed for GitHub Pages.

Registry dependencies added: `gsap` 3.15.1 and `@gsap/react` 2.1.2. The build resolves GSAP core and ScrollTrigger to the existing local global instances and verifies that Galaxy and enhancements import the same React runtime chunk. The SplitText plugin and React hook are bundled. React Bits and third-party license notices remain alongside generated assets.

AnimatedContent claims its real DOM groups before older reveal triggers are released. Keyboard/pointer focus completes a reveal in place, preserving the pressed button and first click. Legacy heading styling is scoped away from SplitText's inner word spans. Existing certificate handlers and gallery dialogs keep their original DOM nodes. Card roots clean up when hidden; pagehide/BFCache handling prevents duplicate mounts and stale imports.

## Verification on November 28, 2026

The production component build passed. Automated checks cover lifecycle cleanup, delayed-import races, BFCache, motion ownership, focus event paths, gallery drag/wheel behavior, bounded tilt, Spotlight fading, reduced-motion fallbacks, duck sound triggers and overlap prevention, project routing and native viewers. A separate audit validates all seven pages, 345 local references, 50 fragments, JavaScript syntax, exact registry source files and protected assets.

The built-in Codex preview covered 1366px desktop, 768px tablet and 390px phone layouts; both themes; the Solar System and independent contact focus; Home heading/duck interaction; About stack/native fallback; certificate filtering, first-click previews and zoom; both curved galleries and full-size keyboard previews; and both single-image projects. No console errors or horizontal overflow were observed in those checks.

Physical touch hardware, audible speaker output and hardware CPU/GPU measurements were not manually verified. Drag/pointer/reduced-motion behavior has automated coverage; OS-level reduced-motion was not toggled in the preview. There is no repository lint command. No separate deployment or pull request is part of this change.
