/*! React Bits: Copyright (c) 2026 David Haz. MIT + Commons Clause; see LICENSE-react-bits.md. */
import{a as S,b as ge,c as ye,e as Ve,f as G}from"./shared-RTDKK7L4.js";var F=S(ye(),1),be=S(Ve(),1);var R=S(ye(),1);var J=S(G(),1),xe=8,Y=4,Ke=2.2,$e=`#version 300 es
in vec2 aPosition;
void main() {
  gl_Position = vec4(aPosition, 0.0, 1.0);
}`,Xe=`#version 300 es
precision highp float;
precision highp int;
uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uFocal;
uniform vec2 uRotation;
uniform float uGloss;
uniform float uDepth;
uniform float uDensity;
uniform float uHueShift;
uniform float uSpeed;
uniform vec2 uMouse;
uniform float uStarGlow;
uniform float uFlareGain;
uniform float uSquash;
uniform float uSaturation;
uniform float uMouseRepulsion;
uniform float uTwinkleIntensity;
uniform float uRotationAngle;
uniform float uRepulsionStrength;
uniform float uMouseActiveFactor;
uniform float uAutoCenterRepulsion;
uniform int uLayers;
uniform vec3 uColors[${Y}];
uniform int uColorCount;
uniform float uWarp;
uniform float uReveal;
uniform float uMode;
uniform vec3 uBackground;
uniform float uOpacity;
out vec4 outColor;

#define STAR_COLOR_CUTOFF 0.2
#define MAT45 mat2(0.7071, -0.7071, 0.7071, 0.7071)
#define PERIOD 3.0

float Hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float tri(float x) {
  return abs(fract(x) * 2.0 - 1.0);
}

float tris(float x) {
  float t = fract(x);
  return 1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0));
}

float trisn(float x) {
  float t = fract(x);
  return 2.0 * (1.0 - smoothstep(0.0, 1.0, abs(2.0 * t - 1.0))) - 1.0;
}

vec3 hsv2rgb(vec3 c) {
  vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
  vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
  return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
}

float Star(vec2 uv, float flare, vec2 radial, float invReach) {
#ifdef WARP
  float along = dot(uv, radial);
  float d = sqrt(max(dot(uv, uv) - uSquash * along * along, 0.0));
#else
  float d = length(uv);
#endif
  float m = uStarGlow / d;
  float rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0));
  m += rays * flare * uFlareGain;
  uv *= MAT45;
  rays = smoothstep(0.0, 1.0, 1.0 - abs(uv.x * uv.y * 1000.0));
  m += rays * 0.3 * flare * uFlareGain;
  m *= smoothstep(1.0, 0.2, d * invReach);
#ifdef WARP
  m *= mix(1.0, smoothstep(1.0, 0.55, length(uv) * invReach), min(uWarp * 4.0, 1.0));
#endif
  return m;
}

vec3 StarLayer(vec2 uv, vec2 radial, vec2 repelAt, float pushCells, float spread) {
  vec3 col = vec3(0.0);
  vec2 gv = fract(uv) - 0.5;
  vec2 id = floor(uv);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 offset = vec2(float(x), float(y));
      vec2 si = id + offset;
      float seed = Hash21(si);
      float size = fract(seed * 345.32);
      float glossLocal = tri(uGloss / (PERIOD * seed + 1.0));
      float flareSize = smoothstep(0.9, 1.0, size) * glossLocal;

#ifdef PALETTE
      float pick = Hash21(si + 7.0) * float(uColorCount);
      vec3 base = uColors[int(min(floor(pick), float(uColorCount - 1)))];
#else
      float red = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 1.0)) + STAR_COLOR_CUTOFF;
      float blu = smoothstep(STAR_COLOR_CUTOFF, 1.0, Hash21(si + 3.0)) + STAR_COLOR_CUTOFF;
      float grn = min(red, blu) * seed;
      vec3 base = vec3(red, grn, blu);
      float hue = atan(base.g - base.r, base.b - base.r) / (2.0 * 3.14159) + 0.5;
      hue = fract(hue + uHueShift / 360.0);
      float sat = length(base - vec3(dot(base, vec3(0.299, 0.587, 0.114)))) * uSaturation;
      float val = max(max(base.r, base.g), base.b);
      base = hsv2rgb(vec3(hue, sat, val));
#endif

      vec2 pad = vec2(tris(seed * 34.0 + uTime * uSpeed / 10.0), tris(seed * 38.0 + uTime * uSpeed / 30.0)) - 0.5;
      vec2 shift = vec2(0.0);
      float invReach = 1.0;
#ifdef REPEL
      vec2 away = si + 0.5 + pad - repelAt;
      float dist = length(away);
      float q = dist * spread;
      float cells = pushCells * exp(-q * q);
      float moved = cells * inversesqrt(1.0 + cells * cells * 2.78);
      shift = away * (moved / max(dist, 0.0001));
      invReach = 1.0 / (1.0 - moved);
#endif
      float star = Star(gv - offset - pad - shift, flareSize, radial, invReach);
      float twinkle = trisn(uTime * uSpeed + seed * 6.2831) * 0.5 + 1.0;
      twinkle = mix(1.0, twinkle, uTwinkleIntensity);
      col += star * twinkle * size * base;
    }
  }
  return col;
}

void main() {
  vec2 focalPx = uFocal * uResolution;
  vec2 uv = (gl_FragCoord.xy - focalPx) / uResolution.y;
  vec2 mouseNorm = uMouse - vec2(0.5);

  vec2 repelAt = vec2(0.0);
  float strength = 0.0;
  float push = 0.0;
  if (uAutoCenterRepulsion > 0.0) {
    strength = uAutoCenterRepulsion;
    push = strength * 0.05;
  } else if (uMouseRepulsion > 0.5) {
    repelAt = (uMouse * uResolution - focalPx) / uResolution.y;
    strength = max(uRepulsionStrength, 0.0);
    push = strength * 0.05 * uMouseActiveFactor;
  } else {
    uv += mouseNorm * 0.1 * uMouseActiveFactor;
  }
  float radius = 0.16 + 0.04 * strength;

  vec2 radial = length(uv) > 0.0001 ? normalize(uv) : vec2(1.0, 0.0);
  float angle = uRotationAngle;
  uv = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * uv;
  uv = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * uv;
  radial = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * radial;
  radial = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * radial;
  repelAt = mat2(cos(angle), -sin(angle), sin(angle), cos(angle)) * repelAt;
  repelAt = mat2(uRotation.x, -uRotation.y, uRotation.y, uRotation.x) * repelAt;

  vec3 col = vec3(0.0);
  float layers = float(uLayers);
  for (int k = 0; k < ${xe}; k++) {
    if (k >= uLayers) break;
    float i = float(k) / layers;
    float depth = fract(i + uDepth);
    float scale = mix(20.0 * uDensity, 0.5 * uDensity, depth);
    float fade = depth * smoothstep(1.0, 0.9, depth);
    vec2 offset = vec2(i * 453.32);
    col += StarLayer(uv * scale + offset, radial, repelAt * scale + offset, push * scale, 1.0 / (scale * radius)) * fade;
  }
  col *= uReveal;

  if (uMode > 1.5) {
    vec3 lit = col * smoothstep(0.0, 0.3, length(col));
    float energy = max(max(lit.r, lit.g), lit.b);
    vec3 tint = lit / max(energy, 0.0001);
    vec3 ink = tint * (0.16 / max(dot(tint, vec3(0.2126, 0.7152, 0.0722)), 0.16));
    float coverage = pow(min(energy * 1.3, 1.0), 1.3) * 0.92 * uOpacity;
    outColor = uMode > 2.5 ? vec4(ink * coverage, coverage) : vec4(mix(uBackground, ink, coverage), 1.0);
  } else if (uMode > 0.5) {
    float alpha = min(smoothstep(0.0, 0.3, length(col)), 1.0) * uOpacity;
    outColor = vec4(col * alpha, alpha);
  } else {
    outColor = vec4(mix(uBackground, col, uOpacity), 1.0);
  }
}`,U=(n,l,c)=>Math.min(c,Math.max(l,n)),Ye=(n,l,c)=>(n?4:0)+(l?2:0)+(c?1:0),Je=(n,l,c,m)=>{let d=`${l?`#define PALETTE
`:""}${c?`#define REPEL
`:""}${m?`#define WARP
`:""}`,f=n.createProgram(),p=n.createShader(n.VERTEX_SHADER),b=n.createShader(n.FRAGMENT_SHADER);return!f||!p||!b?null:(n.shaderSource(p,$e),n.shaderSource(b,Xe.replace(`
`,`
${d}`)),n.compileShader(p),n.compileShader(b),n.attachShader(f,p),n.attachShader(f,b),n.bindAttribLocation(f,0,"aPosition"),n.linkProgram(f),n.deleteShader(p),n.deleteShader(b),f)},Qe=(n,l)=>{if(!n.getProgramParameter(l,n.LINK_STATUS))return null;let c={},m=n.getProgramParameter(l,n.ACTIVE_UNIFORMS);for(let d=0;d<m;d++){let f=n.getActiveUniform(l,d);f&&(c[f.name.replace("[0]","")]=n.getUniformLocation(l,f.name))}return{program:l,uniforms:c}},Ze=({focal:n=[.5,.5],rotation:l=[1,0],starSpeed:c=.5,density:m=1,hueShift:d=140,disableAnimation:f=!1,speed:p=1,mouseInteraction:b=!0,glowIntensity:we=.3,saturation:Ae=0,mouseRepulsion:Se=!0,repulsionStrength:Me=2,twinkleIntensity:Ce=.3,rotationSpeed:Ee=.1,autoCenterRepulsion:Le=0,transparent:Te=!0,lightMode:ke=!1,starColors:Z,starSize:Fe=1,flareIntensity:Pe=1,layers:Oe=4,direction:_e="forward",clickWarp:Ie=!0,intro:De=!0,backgroundColor:Ge,opacity:Ue=1,dpr:ze,className:j="",style:He,...We})=>{let ee=(0,R.useRef)(null),te=(0,R.useRef)(null),z=(0,R.useRef)(null),qe=Array.isArray(Z)?Z.filter(Boolean).slice(0,Y):[],oe={focal:Array.isArray(n)?n:[.5,.5],rotation:Array.isArray(l)?l:[1,0],starSpeed:c,density:Math.max(.01,m),hueShift:d,disableAnimation:f,speed:p,mouseInteraction:b,glowIntensity:Math.max(0,we),saturation:Math.max(0,Ae),mouseRepulsion:Se,repulsionStrength:Me,twinkleIntensity:U(Ce,0,1),rotationSpeed:Ee,autoCenterRepulsion:Math.max(0,Le),transparent:Te,lightMode:ke,palette:qe,starSize:Math.max(0,Fe),flareIntensity:Math.max(0,Pe),layers:U(Math.round(Oe),2,xe),reverse:_e==="backward",clickWarp:Ie,intro:De,backgroundColor:Ge,opacity:U(Ue,0,1),dpr:ze},v=(0,R.useRef)(oe);return v.current=oe,(0,R.useEffect)(()=>{let M=ee.current,h=te.current,t=h?.getContext("webgl2",{alpha:!0,premultipliedAlpha:!0,antialias:!1,depth:!1,stencil:!1});if(!M||!h||!t)return;let ne=t.getExtension("KHR_parallel_shader_compile"),O=new Map,_=(e,a,i)=>{let s=Ye(e,a,i),u=O.get(s);return u||(u={program:Je(t,e,a,i),linked:null,done:!1},O.set(s,u)),u},H=(e,a,i,s)=>{let u=_(e,a,i);if(!u.done&&u.program){if(!s&&ne&&!t.getProgramParameter(u.program,ne.COMPLETION_STATUS_KHR))return null;u.linked=Qe(t,u.program),u.done=!0}return u.linked},y=v.current;if(!H(y.palette.length>0,!1,!1,!0)){O.forEach(e=>e.program&&t.deleteProgram(e.program));return}let ae=t.createBuffer(),W=t.createVertexArray();t.bindVertexArray(W),t.bindBuffer(t.ARRAY_BUFFER,ae),t.bufferData(t.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),t.STATIC_DRAW),t.enableVertexAttribArray(0),t.vertexAttribPointer(0,2,t.FLOAT,!1,0,0);let C=document.createElement("canvas").getContext("2d",{willReadFrequently:!0}),E=window.matchMedia?.("(prefers-reduced-motion: reduce)").matches??!1,q=new Map,re=(e,a)=>{if(!e)return a;let i=String(e);if(q.has(i))return q.get(i);let s=a;if(C){C.clearRect(0,0,1,1),C.fillStyle="#000000",C.fillStyle=i,C.fillRect(0,0,1,1);let[u,x,w]=C.getImageData(0,0,1,1).data;s=[u/255,x/255,w/255]}return q.set(i,s),s},ie=new Float32Array(Y*3),g={x:.5,y:.5,inside:!1},o={time:0,gloss:0,depth:0,angle:0,mx:.5,my:.5,active:0,boost:0,reveal:v.current.intro&&!E?0:1},L=0,T=0,I=!0,B=()=>{let e=v.current;e.palette.forEach((Be,Ne)=>ie.set(re(Be,[1,1,1]),Ne*3));let a=e.lightMode?e.transparent?3:2:e.transparent?1:0,i=re(e.backgroundColor,e.lightMode?[1,1,1]:[0,0,0]),s=o.reveal,u=e.palette.length>0,x=e.autoCenterRepulsion>0||e.mouseRepulsion&&e.repulsionStrength>0&&o.active>0,w=o.boost>0,A=H(u,!1,!1,!0);if(!A)return;let K=(x||w?H(u,x,w,!1):null)??A,r=K.uniforms;t.viewport(0,0,h.width,h.height),t.useProgram(K.program),t.bindVertexArray(W),t.uniform1f(r.uTime,o.time),t.uniform2f(r.uResolution,h.width,h.height),t.uniform2f(r.uFocal,e.focal[0],e.focal[1]),t.uniform2f(r.uRotation,e.rotation[0],e.rotation[1]),t.uniform1f(r.uGloss,o.gloss),t.uniform1f(r.uDepth,o.depth),t.uniform1f(r.uDensity,e.density),t.uniform1f(r.uHueShift,e.hueShift),t.uniform1f(r.uSpeed,e.speed),t.uniform2f(r.uMouse,o.mx,o.my);let $=1+o.boost*5;t.uniform1f(r.uStarGlow,.05*e.glowIntensity*e.starSize/Math.pow($,.6)),t.uniform1f(r.uFlareGain,e.glowIntensity*e.flareIntensity),t.uniform1f(r.uSquash,1-1/($*$)),t.uniform1f(r.uSaturation,e.saturation),t.uniform1f(r.uMouseRepulsion,e.mouseRepulsion?1:0),t.uniform1f(r.uTwinkleIntensity,e.twinkleIntensity),t.uniform1f(r.uRotationAngle,o.angle),t.uniform1f(r.uRepulsionStrength,e.repulsionStrength),t.uniform1f(r.uMouseActiveFactor,o.active),t.uniform1f(r.uAutoCenterRepulsion,e.autoCenterRepulsion),t.uniform1i(r.uLayers,e.layers),t.uniform3fv(r.uColors,ie),t.uniform1i(r.uColorCount,e.palette.length),t.uniform1f(r.uWarp,o.boost);let X=Math.min(1,s/.35);t.uniform1f(r.uReveal,X*X*(3-2*X)),t.uniform1f(r.uMode,a),t.uniform3fv(r.uBackground,i),t.uniform1f(r.uOpacity,e.opacity),t.drawArrays(t.TRIANGLES,0,3)},se=e=>{if(L=0,!I||document.hidden)return;let a=v.current,i=T?U((e-T)/1e3,5e-4,.05):1/60;T=e;let s=a.disableAnimation||E?0:1;a.intro&&!E&&o.reveal<1?(o.reveal=Math.min(1,o.reveal+i/Ke),o.boost=Math.max(o.boost,Math.pow(1-o.reveal,2)*1.4)):(!a.intro||E)&&(o.reveal=1);let u=a.starSpeed/10*(a.reverse?-1:1);o.time+=i*s,o.gloss+=i*u*s,o.depth+=i*u*a.speed*s*(1+o.boost*14),o.angle+=i*a.rotationSpeed*s,o.boost*=Math.exp(-i*1.3),o.boost<.001&&(o.boost=0);let x=1-Math.exp(-i/.325),w=a.mouseInteraction&&g.inside&&!E;w&&(o.mx+=(g.x-o.mx)*x,o.my+=(g.y-o.my)*x);let A=w?1:0;o.active+=(A-o.active)*x,Math.abs(A-o.active)<.001&&(o.active=A),B(),s>0||o.boost>0||o.active!==A||o.reveal<1?L=requestAnimationFrame(se):T=0},k=()=>{!L&&I&&!document.hidden&&(L=requestAnimationFrame(se))},N=()=>{let e=v.current,a=Math.max(1,M.clientWidth),i=Math.max(1,M.clientHeight),s=Math.min(e.dpr||window.devicePixelRatio||1,2);h.width=Math.max(1,Math.round(a*s)),h.height=Math.max(1,Math.round(i*s)),B(),k()},le=e=>{let a=M.getBoundingClientRect(),i=e.clientX-a.left,s=e.clientY-a.top;g.inside=i>=0&&s>=0&&i<=a.width&&s<=a.height,g.x=i/Math.max(1,a.width),g.y=1-s/Math.max(1,a.height)},ue=e=>{le(e),k()},ce=e=>{let a=v.current;le(e),!(!g.inside||!a.clickWarp||E)&&(o.boost=Math.min(1.6,o.boost+1),k())},D=e=>{e.pointerType!=="mouse"&&(g.inside=!1)},fe=()=>{g.inside=!1},de=()=>{T=0,k()},me=new ResizeObserver(N);me.observe(M);let pe=new IntersectionObserver(e=>{I=e.some(a=>a.isIntersecting),I&&(T=0,k())});pe.observe(M),window.addEventListener("pointermove",ue,{passive:!0}),window.addEventListener("pointerdown",ce,{passive:!0}),window.addEventListener("pointerup",D,{passive:!0}),window.addEventListener("pointercancel",D,{passive:!0}),document.documentElement.addEventListener("pointerleave",fe),document.addEventListener("visibilitychange",de),N();let ve=y.autoCenterRepulsion>0||y.mouseInteraction&&y.mouseRepulsion,V=y.palette.length>0;(y.clickWarp||y.intro)&&_(V,!1,!0),ve&&_(V,!0,!1),ve&&y.clickWarp&&_(V,!0,!0);let he=v.current.dpr;return z.current=()=>{let e=v.current;if(e.dpr!==he){he=e.dpr,N();return}L||B(),k()},()=>{cancelAnimationFrame(L),z.current=null,me.disconnect(),pe.disconnect(),window.removeEventListener("pointermove",ue),window.removeEventListener("pointerdown",ce),window.removeEventListener("pointerup",D),window.removeEventListener("pointercancel",D),document.documentElement.removeEventListener("pointerleave",fe),document.removeEventListener("visibilitychange",de),O.forEach(e=>e.program&&t.deleteProgram(e.program)),t.deleteBuffer(ae),t.deleteVertexArray(W),h.isConnected||t.getExtension("WEBGL_lose_context")?.loseContext()}},[]),(0,R.useEffect)(()=>{z.current?.()}),(0,J.jsx)("div",{ref:ee,className:`galaxy-container${j?` ${j}`:""}`,style:He,...We,children:(0,J.jsx)("canvas",{ref:te,className:"galaxy-canvas","aria-hidden":"true"})})},Re=Ze;var P=S(G(),1),je=Object.freeze({density:1,glowIntensity:.3,flareIntensity:1,starSpeed:.5,mouseRepulsion:!0,clickWarp:!0}),Q=class extends F.Component{constructor(){super(...arguments);ge(this,"state",{failed:!1})}static getDerivedStateFromError(){return{failed:!0}}componentDidCatch(){this.props.onError()}render(){return this.state.failed?null:this.props.children}};function et({onReady:n,onError:l}){let c=(0,F.useRef)(null);(0,F.useEffect)(()=>{let d=c.current?.querySelector("canvas"),f=d?.getContext("webgl2");if(!f||f.isContextLost()||!f.getParameter(f.CURRENT_PROGRAM)){l();return}let p=()=>l();return d.addEventListener("webglcontextlost",p),n(),()=>d.removeEventListener("webglcontextlost",p)},[n,l]);let m=window.matchMedia("(max-width: 720px)").matches;return(0,P.jsx)("div",{ref:c,style:{width:"100%",height:"100%",position:"relative"},children:(0,P.jsx)(Re,{...je,dpr:m?.75:1})})}function it(n,{onReady:l,onError:c}){let m=(0,be.createRoot)(n,{identifierPrefix:"portfolio-galaxy-",onUncaughtError:c,onCaughtError:c});return m.render((0,P.jsx)(Q,{onError:c,children:(0,P.jsx)(et,{onReady:l,onError:c})})),()=>m.unmount()}export{je as galaxyConfig,it as mountGalaxy};
