import { readFile } from 'node:fs/promises';

/* Keep the downloaded registry source verbatim. These guarded build adapters
   preserve portfolio screenshot proportions, native scrolling and its dialog. */
export function cardRegistryCompatibility() {
  return {
    name: 'portfolio-circular-gallery-compatibility',
    setup(build) {
      build.onLoad({ filter: /[\\/]react-bits[\\/]CircularGallery[\\/]CircularGallery\.jsx$/ }, async ({ path }) => {
        let source = await readFile(path, 'utf8');
        const replace = (before, after) => {
          if (!source.includes(before)) throw new Error(`CircularGallery registry changed: ${before.slice(0, 70)}`);
          source = source.replace(before, after);
        };
        replace('  onItemClick,\n  onActiveChange,', '  onItemClick,\n  onReady,\n  onError,\n  onActiveChange,');
        replace('    onItemClick,\n    onActiveChange,', '    onItemClick,\n    onReady,\n    onError,\n    onActiveChange,');
        replace('    if (!container || !canvas || !labelLayer || !caption || !gl) return undefined;',
          '    if (!container || !canvas || !labelLayer || !caption || !gl) { settingsRef.current.onError?.(); return undefined; }');
        replace('    if (!program) return undefined;', '    if (!program) { settingsRef.current.onError?.(); return undefined; }');
        replace('  vec2 crop = aspect > uImageAspect ? vec2(1.0, uImageAspect / aspect) : vec2(aspect / uImageAspect, 1.0);\n  vec3 image = texture(uTexture, (uv - 0.5) * crop + 0.5).rgb;',
          '  vec2 fit = aspect > uImageAspect ? vec2(aspect / uImageAspect, 1.0) : vec2(1.0, uImageAspect / aspect);\n  vec2 fitted = (uv - 0.5) * fit + 0.5;\n  float inside = step(0.0, fitted.x) * step(fitted.x, 1.0) * step(0.0, fitted.y) * step(fitted.y, 1.0);\n  vec3 image = mix(uPlaceholder, texture(uTexture, clamp(fitted, 0.0, 1.0)).rgb, inside);');
        replace('      image.onload = () => {\n        if (!textures.has(url)) return;',
          '      image.onload = () => {\n        if (!textures.has(url) || gl.isContextLost()) return;');
        replace('        entry.loaded = true;\n        wake();', '        entry.loaded = true;\n        settingsRef.current.onReady?.();\n        wake();');
        replace('      image.src = url;', '      image.onerror = () => settingsRef.current.onError?.();\n      image.src = url;');
        replace('    const onWheel = event => {\n      const unit',
          '    const onWheel = event => {\n      if (Math.abs(event.deltaY) >= Math.abs(event.deltaX) && !event.shiftKey) return;\n      const unit');
        replace('      focus: index => setSlot(slotFor(index), false),', '      focus: index => setSlot(slotFor(index)),');
        replace('              onClick={() => engineRef.current?.open(index)}',
          '              onClick={() => {\n                settingsRef.current.onItemClick?.(item, index);\n                if (settingsRef.current.openOnClick) engineRef.current?.open(index);\n                else engineRef.current?.focus(index);\n              }}');
        replace('      textures.forEach(entry => entry.texture && gl.deleteTexture(entry.texture));',
          '      textures.forEach(entry => entry.texture && gl.deleteTexture(entry.texture));\n      textures.clear();');
        return { contents: source, loader: 'jsx' };
      });
    }
  };
}
