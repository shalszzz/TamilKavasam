import React, { useEffect, useRef } from 'react';

export const SKY_FULL_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_093712_934889a1-5507-486a-85e0-31c87bb725b2.png&w=2400&q=88';
export const SKY_PLACEHOLDER_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_093712_934889a1-5507-486a-85e0-31c87bb725b2.png&w=640&q=70';
export const PAINTING_URL = '/hero-machine.jpg';
export const HAND_URL = '/hero-hand.png';
export const NIGHT_URL =
  'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261130_094037_b5fcf34f-3245-4e3e-9e1d-9d2a2d441bf9.png&w=2400&q=88';

interface SkyTearCanvasProps {
  mode: 'hero' | 'night';
  onFirstMove?: () => void;
}

interface TearPoint {
  x: number;
  y: number;
  radius: number;
  born: number;
  duration: number;
}

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uSky;
uniform sampler2D uUnder;
uniform sampler2D uHand;

uniform float uAspect;
uniform float uSkyAspect;
uniform float uUnderAspect;
uniform float uTime;
uniform float uOpen;
uniform float uSplit;
uniform int uMode;

uniform vec2 uPointer;
uniform float uPointerActive;
uniform vec4 uTears[18];

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

float smax(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0);
  return mix(b, a, h) + k * h * (1.0 - h);
}

vec2 coverUv(vec2 uv, float viewAsp, float texAsp, float zoom, vec2 shift) {
  vec2 centered = uv - 0.5;
  if (viewAsp > texAsp) {
    centered.y *= texAsp / viewAsp;
  } else {
    centered.x *= viewAsp / texAsp;
  }
  centered /= zoom;
  return centered + 0.5 + shift;
}

void main() {
  vec2 p = (vUv - 0.5) * vec2(uAspect, 1.0);

  // Base field
  float field = -1.0;
  vec2 holeCenter = vec2(0.0, -0.03);

  if (uMode == 0) {
    vec2 hp = p - holeCenter;
    hp.x /= 0.86;
    float baseN = (fbm(p * 3.8 + vec2(2.4, 5.1)) - 0.5) * 0.16;
    float baseR = 0.235 * uOpen;
    field = (baseR + baseN) - length(hp);
    if (uOpen <= 0.001) field = -1.0;
  } else {
    float splitLine = (uSplit - 0.5) * uAspect + p.y * 0.11;
    float splitN = (fbm(vec2(p.y * 4.2, 3.7)) - 0.5) * 0.34;
    field = p.x - (splitLine + splitN);
  }

  // Live pointer tear
  if (uPointerActive > 0.5) {
    float liveField = 0.075 - length(p - uPointer);
    field = smax(field, liveField, 0.045);
  }

  // Trail & click tears
  for (int i = 0; i < 18; i++) {
    vec4 t = uTears[i];
    if (t.z > 0.0001) {
      float age = t.w;
      float grow = smoothstep(0.0, 0.07, age);
      float shrink = 1.0 - smoothstep(0.07, 1.0, age);
      float r = t.z * grow * shrink;
      float tf = r - length(p - t.xy);
      field = smax(field, tf, 0.045);
    }
  }

  // Three octaves of ragged paper edge noise
  float eNoise =
    (noise(p * 13.0 + 1.3) - 0.5) * 0.05 +
    (noise(p * 42.0 + 7.9) - 0.5) * 0.022 +
    (noise(p * 120.0 + 19.4) - 0.5) * 0.006;
  field += eNoise;

  // Sky UV with slow drift, noise flow, and pointer parallax
  float drift = sin(uTime * 0.0523598) * 0.012;
  vec2 flow = vec2(
    noise(vUv * 2.5 + uTime * 0.04) - 0.5,
    noise(vUv * 2.5 + 11.3 + uTime * 0.04) - 0.5
  ) * 0.006;
  vec2 ptrNorm = uPointer / max(uAspect, 1.0);
  vec2 skyShift = vec2(drift, 0.0) + flow + ptrNorm * 0.006;
  vec2 skyUv = clamp(coverUv(vUv, uAspect, uSkyAspect, 1.06, skyShift), 0.001, 0.999);
  vec3 skyCol = texture2D(uSky, skyUv).rgb;

  // Underneath texture with opposite parallax
  vec2 underShift = -ptrNorm * (uMode == 0 ? 0.016 : 0.008);
  float underZoom = uMode == 0 ? 1.10 : 1.04;
  vec2 underUv = clamp(coverUv(vUv, uAspect, uUnderAspect, underZoom, underShift), 0.001, 0.999);
  vec3 underCol = texture2D(uUnder, underUv).rgb;

  // Inner rim shadow inside the hole
  float innerShade = mix(0.42, 1.0, smoothstep(0.0, 0.075, field));
  underCol *= innerShade;

  // Paper edge core & lifted lip
  float coreW = mix(0.007, 0.023, noise(p * 26.0 + 4.2));
  float fibre = (noise(p * 210.0) - 0.5) * 0.05;
  vec3 paperCore = vec3(0.984, 0.980, 0.965) + fibre;
  paperCore *= mix(0.86, 1.0, smoothstep(0.0, -0.004, field));

  // Lifted lip darkening outside core
  float lip = smoothstep(-coreW - 0.05, -coreW, field);
  skyCol *= 1.0 - 0.13 * lip;
  float lipHighlight = smoothstep(-coreW - 0.006, -coreW - 0.001, field) * (1.0 - smoothstep(-coreW - 0.001, -coreW + 0.001, field));
  skyCol += vec3(0.07) * lipHighlight;

  // Composite sky -> paper core -> under
  float holeMask = smoothstep(-0.002, 0.002, field);
  float coreMask = smoothstep(-coreW - 0.002, -coreW + 0.002, field) * (1.0 - holeMask);

  vec3 col = mix(skyCol, paperCore, coreMask);
  col = mix(col, underCol, holeMask);

  // Hand overlay (hero mode only)
  if (uMode == 0 && uOpen > 0.5) {
    float handProg = smoothstep(0.5, 1.0, min(uOpen, 1.0));
    float dropY = (1.0 - handProg) * 0.05;
    vec2 handCenter = holeCenter + vec2(0.045, -0.165 + dropY);
    vec2 handUv = (p - handCenter) / 0.5 + 0.5;
    if (handUv.x >= 0.0 && handUv.x <= 1.0 && handUv.y >= 0.0 && handUv.y <= 1.0) {
      vec4 handSample = texture2D(uHand, handUv);
      // Fade wrist corner (top-right: x > 0.5, y > 0.5 in flipped WebGL coords)
      float wristFade = 1.0 - smoothstep(0.25, 0.85, handUv.x * handUv.y);
      float hAlpha = handSample.a * handProg * wristFade;

      // Soft offset shadow onto paper outside hole
      vec2 shUv = handUv - vec2(0.025, -0.03);
      if (shUv.x >= 0.0 && shUv.x <= 1.0 && shUv.y >= 0.0 && shUv.y <= 1.0) {
        float shAlpha = texture2D(uHand, shUv).a * handProg * wristFade * (1.0 - holeMask);
        col *= 1.0 - 0.42 * shAlpha;
      }

      float handShade = mix(1.0, 0.62, holeMask);
      col = mix(col, handSample.rgb * handShade, hAlpha);
    }
  }

  // Subtle animated film grain (+-0.9%)
  float grain = (hash(vUv * 900.0 + fract(uTime * 13.7)) - 0.5) * 0.018;
  col += grain;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

export const SkyTearCanvas: React.FC<SkyTearCanvasProps> = ({ mode, onFirstMove }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT_SRC));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG_SRC));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uSky = gl.getUniformLocation(prog, 'uSky');
    const uUnder = gl.getUniformLocation(prog, 'uUnder');
    const uHand = gl.getUniformLocation(prog, 'uHand');
    const uAspect = gl.getUniformLocation(prog, 'uAspect');
    const uSkyAspect = gl.getUniformLocation(prog, 'uSkyAspect');
    const uUnderAspect = gl.getUniformLocation(prog, 'uUnderAspect');
    const uTime = gl.getUniformLocation(prog, 'uTime');
    const uOpen = gl.getUniformLocation(prog, 'uOpen');
    const uSplit = gl.getUniformLocation(prog, 'uSplit');
    const uMode = gl.getUniformLocation(prog, 'uMode');
    const uPointer = gl.getUniformLocation(prog, 'uPointer');
    const uPointerActive = gl.getUniformLocation(prog, 'uPointerActive');
    const uTears = gl.getUniformLocation(prog, 'uTears');

    const loadTex = (url: string, unit: number): Promise<number> =>
      new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const tex = gl.createTexture();
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          resolve(img.width / Math.max(1, img.height));
        };
        img.onerror = () => resolve(16 / 9);
        img.src = url;
      });

    let skyAsp = 16 / 9;
    let underAsp = 16 / 9;
    let readyAt: number | null = null;

    const loads: Promise<number>[] = [
      loadTex(SKY_FULL_URL, 0).then((a) => (skyAsp = a)),
      loadTex(mode === 'hero' ? PAINTING_URL : NIGHT_URL, 1).then((a) => (underAsp = a)),
    ];
    if (mode === 'hero') {
      loads.push(loadTex(HAND_URL, 2));
    }

    let cancelled = false;
    Promise.all(loads).then(() => {
      if (!cancelled) readyAt = performance.now();
    });

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tears: TearPoint[] = [];
    const pointer = { x: 0, y: 0, active: false, lastX: 99, lastY: 99 };
    let movedOnce = false;

    const toAspectCoords = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const aspect = rect.width / Math.max(1, rect.height);
      const u = (clientX - rect.left) / Math.max(1, rect.width);
      const v = 1 - (clientY - rect.top) / Math.max(1, rect.height);
      return { x: (u - 0.5) * aspect, y: v - 0.5 };
    };

    const addTear = (x: number, y: number, radius: number, duration: number) => {
      if (tears.length >= 18) tears.shift();
      tears.push({ x, y, radius, born: performance.now(), duration });
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!movedOnce) {
        movedOnce = true;
        onFirstMove?.();
      }
      const pt = toAspectCoords(e.clientX, e.clientY);
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.active = true;

      const dist = Math.hypot(pt.x - pointer.lastX, pt.y - pointer.lastY);
      if (dist >= 0.055) {
        pointer.lastX = pt.x;
        pointer.lastY = pt.y;
        const r = 0.085 + Math.random() * 0.03;
        addTear(pt.x, pt.y, r, mode === 'hero' ? 2800 : 3600);
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    const handlePointerDown = (e: PointerEvent) => {
      const pt = toAspectCoords(e.clientX, e.clientY);
      pointer.x = pt.x;
      pointer.y = pt.y;
      pointer.active = true;
      addTear(pt.x, pt.y, 0.17, mode === 'hero' ? 4200 : 3600);
    };

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('pointerdown', handlePointerDown);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };

    let visible = true;
    const io = new IntersectionObserver(
      (entries) => {
        visible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    let rafId = 0;
    const tearVec = new Float32Array(18 * 4);

    const render = (now: number) => {
      if (cancelled) return;
      rafId = requestAnimationFrame(render);
      if (!visible || !readyAt) return;

      resize();
      const aspect = canvas.width / Math.max(1, canvas.height);

      // Opening factor
      let openFactor = 1.0;
      let splitPos = 0.6;
      if (!reducedMotion) {
        const elapsed = Math.max(0, (now - readyAt - 350) / 1000);
        const t = Math.min(1, elapsed / 1.5);
        // Quartic ease-out with slight overshoot
        const inv = 1 - t;
        const quart = 1 - inv * inv * inv * inv;
        const overshoot = Math.sin(t * Math.PI) * 0.055 * (1 - t);
        openFactor = t <= 0 ? 0 : quart + overshoot;
        splitPos = 1.15 - 0.55 * quart;
      }

      // Prune & pack tears
      for (let i = tears.length - 1; i >= 0; i--) {
        if (now - tears[i].born > tears[i].duration) {
          tears.splice(i, 1);
        }
      }
      tearVec.fill(0);
      for (let i = 0; i < tears.length && i < 18; i++) {
        const t = tears[i];
        tearVec[i * 4 + 0] = t.x;
        tearVec[i * 4 + 1] = t.y;
        tearVec[i * 4 + 2] = t.radius;
        tearVec[i * 4 + 3] = Math.min(1, (now - t.born) / t.duration);
      }

      gl.uniform1i(uSky, 0);
      gl.uniform1i(uUnder, 1);
      gl.uniform1i(uHand, 2);
      gl.uniform1f(uAspect, aspect);
      gl.uniform1f(uSkyAspect, skyAsp);
      gl.uniform1f(uUnderAspect, underAsp);
      gl.uniform1f(uTime, reducedMotion ? 0 : now * 0.001);
      gl.uniform1f(uOpen, openFactor);
      gl.uniform1f(uSplit, splitPos);
      gl.uniform1i(uMode, mode === 'hero' ? 0 : 1);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      gl.uniform1f(uPointerActive, pointer.active ? 1.0 : 0.0);
      gl.uniform4fv(uTears, tearVec);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      io.disconnect();
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [mode, onFirstMove]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 h-full w-full block"
      style={{ touchAction: 'none' }}
    />
  );
};
