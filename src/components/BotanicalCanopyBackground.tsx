import { useEffect, useRef } from 'react';
import { CanopyPreset } from '../types/plant';

interface BotanicalCanopyBackgroundProps {
  darkMode: boolean;
  interactiveMotion?: boolean;
  canopyPreset?: CanopyPreset;
  leafDensity?: number;
}

const PRESET_PALETTES: Record<
  CanopyPreset,
  {
    bgTop: string;
    bgMid: string;
    bgBottom: string;
    pool1: string;
    pool2: string;
    cursorRgb: string;
    veinRgb: string;
    moteRgb: string;
    darkFills: string[];
    darkVeinStrokes: string[];
  }
> = {
  'emerald-rainforest': {
    bgTop: '#03120A',
    bgMid: '#072213',
    bgBottom: '#04160C',
    pool1: 'rgba(22, 101, 52, 0.26)',
    pool2: 'rgba(20, 92, 51, 0.24)',
    cursorRgb: '52, 211, 153',
    veinRgb: '74, 222, 128',
    moteRgb: '110, 231, 183',
    darkFills: [
      'rgba(11, 48, 27, 0.72)',
      'rgba(16, 66, 38, 0.64)',
      'rgba(22, 86, 49, 0.56)',
      'rgba(14, 58, 33, 0.68)',
    ],
    darkVeinStrokes: [
      'rgba(74, 222, 128, 0.24)',
      'rgba(110, 231, 183, 0.22)',
      'rgba(52, 211, 153, 0.26)',
      'rgba(74, 222, 128, 0.2)',
    ],
  },
  'moonlit-fern': {
    bgTop: '#030E12',
    bgMid: '#061F22',
    bgBottom: '#031316',
    pool1: 'rgba(13, 94, 90, 0.26)',
    pool2: 'rgba(17, 78, 86, 0.24)',
    cursorRgb: '94, 234, 212',
    veinRgb: '94, 234, 212',
    moteRgb: '153, 246, 228',
    darkFills: [
      'rgba(9, 44, 46, 0.72)',
      'rgba(14, 62, 60, 0.64)',
      'rgba(19, 78, 70, 0.56)',
      'rgba(11, 52, 50, 0.68)',
    ],
    darkVeinStrokes: [
      'rgba(94, 234, 212, 0.24)',
      'rgba(153, 246, 228, 0.2)',
      'rgba(52, 211, 153, 0.24)',
      'rgba(94, 234, 212, 0.2)',
    ],
  },
  'deep-moss': {
    bgTop: '#071207',
    bgMid: '#10240E',
    bgBottom: '#081608',
    pool1: 'rgba(63, 98, 18, 0.24)',
    pool2: 'rgba(42, 82, 24, 0.24)',
    cursorRgb: '163, 230, 53',
    veinRgb: '163, 230, 53',
    moteRgb: '190, 242, 100',
    darkFills: [
      'rgba(24, 48, 14, 0.74)',
      'rgba(32, 62, 19, 0.65)',
      'rgba(40, 76, 23, 0.56)',
      'rgba(27, 54, 16, 0.7)',
    ],
    darkVeinStrokes: [
      'rgba(163, 230, 53, 0.22)',
      'rgba(190, 242, 100, 0.2)',
      'rgba(132, 204, 22, 0.24)',
      'rgba(163, 230, 53, 0.18)',
    ],
  },
};

interface VeinPoint {
  baseX: number;
  baseY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface LateralVein {
  startT: number;
  side: -1 | 1;
  lengthRatio: number;
  angle: number;
  curve: number;
  points: VeinPoint[];
}

interface MidribStructure {
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  phase: number;
  laterals: LateralVein[];
  pulseOffset: number;
}

type LeafSpecies = 'lanceolate' | 'monstera' | 'fern';

interface CanopyLeaf {
  species: LeafSpecies;
  nx: number; // normalized 0..1 x
  ny: number; // normalized 0..1 y
  size: number;
  baseAngle: number;
  depth: number; // 0.35..1
  phase: number;
  swaySpeed: number;
  swayAmp: number;
  hueIndex: number;
  angleOffset: number;
  angleVel: number;
  offsetX: number;
  offsetY: number;
  vx: number;
  vy: number;
}

interface DewMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  phase: number;
}

interface ClickRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

function quadPoint(
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  t: number
): { x: number; y: number } {
  const mt = 1 - t;
  return {
    x: mt * mt * x0 + 2 * mt * t * cx + t * t * x1,
    y: mt * mt * y0 + 2 * mt * t * cy + t * t * y1,
  };
}

function quadTangent(
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  t: number
): { tx: number; ty: number } {
  const tx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx);
  const ty = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy);
  const len = Math.hypot(tx, ty) || 1;
  return { tx: tx / len, ty: ty / len };
}

function createVeinStructures(width: number, height: number): MidribStructure[] {
  const templates = [
    // Sweeping botanical leaf blade from bottom-left toward center
    { x0: -0.04, y0: 0.92, cx: 0.2, cy: 0.56, x1: 0.44, y1: 0.24, count: 9 },
    // Sweeping leaf architecture from top-right down-left
    { x0: 1.04, y0: 0.1, cx: 0.78, cy: 0.4, x1: 0.54, y1: 0.68, count: 9 },
    // Left-edge midrib framing
    { x0: 0.02, y0: 0.14, cx: 0.14, cy: 0.36, x1: 0.22, y1: 0.62, count: 7 },
    // Bottom-right arching leaf spine
    { x0: 0.96, y0: 0.96, cx: 0.72, cy: 0.76, x1: 0.52, y1: 0.52, count: 8 },
    // Top-center subtle canopy rib
    { x0: 0.38, y0: -0.04, cx: 0.46, cy: 0.16, x1: 0.6, y1: 0.34, count: 6 },
  ];

  const diag = Math.hypot(width, height);

  return templates.map((tpl, idx) => {
    const x0 = tpl.x0 * width;
    const y0 = tpl.y0 * height;
    const cx = tpl.cx * width;
    const cy = tpl.cy * height;
    const x1 = tpl.x1 * width;
    const y1 = tpl.y1 * height;
    const laterals: LateralVein[] = [];

    for (let i = 1; i <= tpl.count; i++) {
      const t = i / (tpl.count + 1);
      const origin = quadPoint(x0, y0, cx, cy, x1, y1, t);
      const { tx, ty } = quadTangent(x0, y0, cx, cy, x1, y1, t);
      const baseAngle = Math.atan2(ty, tx);
      // Taper lateral veins toward leaf tip and base
      const envelope = Math.sin(t * Math.PI);
      const veinLen = diag * (0.08 + 0.1 * envelope);

      for (const side of [-1, 1] as const) {
        const angle = baseAngle + side * (0.72 + (1 - t) * 0.18);
        const pts: VeinPoint[] = [];
        const segments = 5;
        for (let s = 0; s <= segments; s++) {
          const st = s / segments;
          const bend = side * Math.sin(st * Math.PI) * veinLen * 0.18;
          const px =
            origin.x +
            Math.cos(angle) * (veinLen * st) -
            Math.sin(angle) * bend;
          const py =
            origin.y +
            Math.sin(angle) * (veinLen * st) +
            Math.cos(angle) * bend;
          pts.push({ baseX: px, baseY: py, x: px, y: py, vx: 0, vy: 0 });
        }
        laterals.push({
          startT: t,
          side,
          lengthRatio: envelope,
          angle,
          curve: 0.18,
          points: pts,
        });
      }
    }

    return {
      x0,
      y0,
      cx,
      cy,
      x1,
      y1,
      phase: idx * 1.37,
      laterals,
      pulseOffset: idx * 0.23,
    };
  });
}

function createCanopyLeaves(): CanopyLeaf[] {
  const placements: Array<{
    nx: number;
    ny: number;
    species: LeafSpecies;
    size: number;
    angle: number;
    depth: number;
  }> = [
    // Perimeter & corner statement leaves
    { nx: 0.05, ny: 0.16, species: 'monstera', size: 155, angle: 0.55, depth: 0.9 },
    { nx: 0.94, ny: 0.2, species: 'monstera', size: 165, angle: -2.25, depth: 0.92 },
    { nx: 0.08, ny: 0.84, species: 'fern', size: 175, angle: -0.65, depth: 0.88 },
    { nx: 0.92, ny: 0.86, species: 'monstera', size: 150, angle: -2.6, depth: 0.85 },
    { nx: 0.16, ny: 0.48, species: 'lanceolate', size: 118, angle: 0.35, depth: 0.65 },
    { nx: 0.86, ny: 0.54, species: 'fern', size: 148, angle: -2.45, depth: 0.72 },
    { nx: 0.26, ny: 0.1, species: 'lanceolate', size: 96, angle: 1.05, depth: 0.55 },
    { nx: 0.74, ny: 0.11, species: 'lanceolate', size: 108, angle: 2.15, depth: 0.58 },
    { nx: 0.34, ny: 0.9, species: 'lanceolate', size: 112, angle: -1.15, depth: 0.6 },
    { nx: 0.68, ny: 0.92, species: 'fern', size: 136, angle: -1.9, depth: 0.68 },
    // Deeper atmospheric mid-canopy leaves
    { nx: 0.44, ny: 0.28, species: 'lanceolate', size: 88, angle: 0.75, depth: 0.42 },
    { nx: 0.58, ny: 0.42, species: 'monstera', size: 105, angle: -1.8, depth: 0.4 },
    { nx: 0.32, ny: 0.62, species: 'lanceolate', size: 94, angle: -0.45, depth: 0.44 },
    { nx: 0.72, ny: 0.68, species: 'lanceolate', size: 98, angle: -2.1, depth: 0.46 },
    { nx: 0.5, ny: 0.74, species: 'fern', size: 114, angle: -1.55, depth: 0.38 },
    { nx: 0.18, ny: 0.28, species: 'fern', size: 120, angle: 0.85, depth: 0.52 },
    { nx: 0.82, ny: 0.34, species: 'lanceolate', size: 102, angle: 2.45, depth: 0.5 },
    { nx: 0.03, ny: 0.56, species: 'lanceolate', size: 126, angle: 0.15, depth: 0.78 },
    { nx: 0.97, ny: 0.68, species: 'lanceolate', size: 124, angle: -2.9, depth: 0.76 },
  ];

  return placements.map((p, i) => ({
    species: p.species,
    nx: p.nx,
    ny: p.ny,
    size: p.size,
    baseAngle: p.angle,
    depth: p.depth,
    phase: i * 0.83,
    swaySpeed: 0.45 + (i % 5) * 0.11,
    swayAmp: 0.035 + (1 - p.depth) * 0.025,
    hueIndex: i % 4,
    angleOffset: 0,
    angleVel: 0,
    offsetX: 0,
    offsetY: 0,
    vx: 0,
    vy: 0,
  }));
}

function createMotes(width: number, height: number, count: number): DewMote[] {
  const motes: DewMote[] = [];
  for (let i = 0; i < count; i++) {
    motes.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.18,
      vy: -0.14 - Math.random() * 0.24,
      radius: 1.1 + Math.random() * 2.1,
      alpha: 0.2 + Math.random() * 0.45,
      phase: Math.random() * Math.PI * 2,
    });
  }
  return motes;
}

function drawLanceolateLeaf(
  ctx: CanvasRenderingContext2D,
  size: number,
  fill: string,
  veinStroke: string
) {
  // Blade silhouette
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(size * 0.28, -size * 0.32, size * 0.74, -size * 0.24, size, 0);
  ctx.bezierCurveTo(size * 0.74, size * 0.24, size * 0.28, size * 0.32, 0, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();

  // Midrib
  ctx.beginPath();
  ctx.moveTo(-size * 0.08, 0);
  ctx.quadraticCurveTo(size * 0.5, -size * 0.015, size * 0.94, 0);
  ctx.strokeStyle = veinStroke;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Curved lateral veins inside leaf blade
  ctx.lineWidth = 0.75;
  for (let i = 1; i <= 5; i++) {
    const t = i / 6;
    const x = size * t;
    const span = Math.sin(t * Math.PI) * size * 0.2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + size * 0.08, -span * 0.55, x + size * 0.15, -span * 0.92);
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + size * 0.08, span * 0.55, x + size * 0.15, span * 0.92);
    ctx.stroke();
  }
}

function drawMonsteraLeaf(
  ctx: CanvasRenderingContext2D,
  size: number,
  fill: string,
  veinStroke: string
) {
  // Heart-lobed fenestrated silhouette
  ctx.beginPath();
  ctx.moveTo(0, 0);
  // Top lobe with 2 fenestration notches
  ctx.bezierCurveTo(-size * 0.08, -size * 0.28, size * 0.18, -size * 0.48, size * 0.34, -size * 0.34);
  ctx.lineTo(size * 0.22, -size * 0.16);
  ctx.lineTo(size * 0.42, -size * 0.31);
  ctx.bezierCurveTo(size * 0.54, -size * 0.32, size * 0.62, -size * 0.26, size * 0.66, -size * 0.2);
  ctx.lineTo(size * 0.5, -size * 0.1);
  ctx.lineTo(size * 0.74, -size * 0.16);
  ctx.bezierCurveTo(size * 0.86, -size * 0.12, size * 0.95, -size * 0.05, size, 0);
  // Bottom lobe mirrored
  ctx.bezierCurveTo(size * 0.95, size * 0.05, size * 0.86, size * 0.12, size * 0.74, size * 0.16);
  ctx.lineTo(size * 0.5, size * 0.1);
  ctx.lineTo(size * 0.66, size * 0.2);
  ctx.bezierCurveTo(size * 0.62, size * 0.26, size * 0.54, size * 0.32, size * 0.42, size * 0.31);
  ctx.lineTo(size * 0.22, size * 0.16);
  ctx.lineTo(size * 0.34, size * 0.34);
  ctx.bezierCurveTo(size * 0.18, size * 0.48, -size * 0.08, size * 0.28, 0, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();

  // Midrib & primary ribs
  ctx.strokeStyle = veinStroke;
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(-size * 0.1, 0);
  ctx.lineTo(size * 0.94, 0);
  ctx.stroke();

  ctx.lineWidth = 0.85;
  const ribPositions = [0.2, 0.46, 0.72];
  ribPositions.forEach((p, idx) => {
    const x = size * p;
    const reach = size * (0.28 - idx * 0.06);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + size * 0.06, -reach * 0.55, x + size * 0.12, -reach);
    ctx.moveTo(x, 0);
    ctx.quadraticCurveTo(x + size * 0.06, reach * 0.55, x + size * 0.12, reach);
    ctx.stroke();
  });
}

function drawFernFrond(
  ctx: CanvasRenderingContext2D,
  size: number,
  fill: string,
  veinStroke: string
) {
  // Rachis spine
  ctx.beginPath();
  ctx.moveTo(-size * 0.08, 0);
  ctx.quadraticCurveTo(size * 0.48, -size * 0.07, size, -size * 0.02);
  ctx.strokeStyle = veinStroke;
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = fill;
  const pairs = 9;
  for (let i = 1; i <= pairs; i++) {
    const t = i / (pairs + 1);
    const px = size * t;
    const py = -size * 0.07 * 2 * t * (1 - t) - size * 0.02 * t;
    const pinnaLen = size * 0.23 * Math.sin(t * Math.PI * 0.92 + 0.18);
    const pinnaW = pinnaLen * 0.26;

    // Upper pinna
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + pinnaLen * 0.45, py - pinnaLen * 0.75 - pinnaW, px + pinnaLen * 0.72, py - pinnaLen);
    ctx.quadraticCurveTo(px + pinnaLen * 0.35, py - pinnaLen * 0.4 + pinnaW, px, py);
    ctx.fill();

    // Lower pinna
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.quadraticCurveTo(px + pinnaLen * 0.45, py + pinnaLen * 0.75 + pinnaW, px + pinnaLen * 0.72, py + pinnaLen);
    ctx.quadraticCurveTo(px + pinnaLen * 0.35, py + pinnaLen * 0.4 - pinnaW, px, py);
    ctx.fill();
  }
}

export function BotanicalCanopyBackground({
  darkMode,
  interactiveMotion = true,
  canopyPreset = 'emerald-rainforest',
  leafDensity = 1,
}: BotanicalCanopyBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = PRESET_PALETTES[canopyPreset] || PRESET_PALETTES['emerald-rainforest'];
    const clampedDensity = Math.max(0.55, Math.min(1.45, leafDensity));
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = mediaQuery.matches || !interactiveMotion;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    let veins = createVeinStructures(width, height);
    const allLeaves = createCanopyLeaves();
    const visibleLeafCount = Math.max(
      8,
      Math.min(allLeaves.length, Math.round(allLeaves.length * (clampedDensity / 1.3)))
    );
    const leaves = allLeaves.slice(0, visibleLeafCount);
    const baseMoteCount = Math.round((width < 640 ? 20 : 34) * clampedDensity);
    let motes = createMotes(width, height, baseMoteCount);
    const ripples: ClickRipple[] = [];

    const pointer = {
      x: width * 0.55,
      y: height * 0.4,
      smoothX: width * 0.55,
      smoothY: height * 0.4,
      vx: 0,
      vy: 0,
      active: false,
    };

    let scrollY = window.scrollY;
    let rafId = 0;
    let lastTime = performance.now();

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      veins = createVeinStructures(width, height);
      motes = createMotes(width, height, Math.round((width < 640 ? 20 : 34) * clampedDensity));
    };

    const handlePointerMove = (e: PointerEvent) => {
      const dx = e.clientX - pointer.x;
      const dy = e.clientY - pointer.y;
      pointer.vx = Math.max(-24, Math.min(24, dx));
      pointer.vy = Math.max(-24, Math.min(24, dy));
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (reducedMotion) return;
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 12,
        maxRadius: Math.min(460, Math.max(width, height) * 0.36),
        alpha: 0.45,
      });
    };

    const handleScroll = () => {
      scrollY = window.scrollY;
    };

    const handleMotionChange = () => {
      reducedMotion = mediaQuery.matches || !interactiveMotion;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    mediaQuery.addEventListener('change', handleMotionChange);

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const timeSec = now * 0.001;

      // Smooth pointer tracking
      pointer.smoothX += (pointer.x - pointer.smoothX) * 0.1;
      pointer.smoothY += (pointer.y - pointer.smoothY) * 0.1;
      pointer.vx *= 0.92;
      pointer.vy *= 0.92;

      ctx.clearRect(0, 0, width, height);

      // 1. Deep Atmospheric Base Gradient
      if (darkMode) {
        const bgGrad = ctx.createLinearGradient(0, 0, width, height);
        bgGrad.addColorStop(0, palette.bgTop);
        bgGrad.addColorStop(0.48, palette.bgMid);
        bgGrad.addColorStop(1, palette.bgBottom);
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, width, height);

        // Ambient dappled conservatory light pools
        const driftX = Math.sin(timeSec * 0.18) * width * 0.04;
        const driftY = Math.cos(timeSec * 0.14) * height * 0.04;

        const pool1 = ctx.createRadialGradient(
          width * 0.22 + driftX,
          height * 0.25 + driftY,
          20,
          width * 0.22 + driftX,
          height * 0.25 + driftY,
          width * 0.52
        );
        pool1.addColorStop(0, palette.pool1);
        pool1.addColorStop(0.5, 'rgba(13, 66, 36, 0.12)');
        pool1.addColorStop(1, 'rgba(3, 18, 10, 0)');
        ctx.fillStyle = pool1;
        ctx.fillRect(0, 0, width, height);

        const pool2 = ctx.createRadialGradient(
          width * 0.8 - driftX * 0.8,
          height * 0.72 - driftY * 0.8,
          20,
          width * 0.8 - driftX * 0.8,
          height * 0.72 - driftY * 0.8,
          width * 0.48
        );
        pool2.addColorStop(0, palette.pool2);
        pool2.addColorStop(0.6, 'rgba(9, 48, 26, 0.1)');
        pool2.addColorStop(1, 'rgba(3, 18, 10, 0)');
        ctx.fillStyle = pool2;
        ctx.fillRect(0, 0, width, height);

        // Interactive cursor chlorophyll glow
        if (!reducedMotion) {
          const cursorGlow = ctx.createRadialGradient(
            pointer.smoothX,
            pointer.smoothY,
            8,
            pointer.smoothX,
            pointer.smoothY,
            300
          );
          cursorGlow.addColorStop(0, `rgba(${palette.cursorRgb}, 0.13)`);
          cursorGlow.addColorStop(0.42, `rgba(${palette.cursorRgb}, 0.06)`);
          cursorGlow.addColorStop(1, 'rgba(6, 28, 16, 0)');
          ctx.fillStyle = cursorGlow;
          ctx.fillRect(0, 0, width, height);
        }
      } else {
        const lightGrad = ctx.createLinearGradient(0, 0, width, height);
        lightGrad.addColorStop(0, '#F7F8F5');
        lightGrad.addColorStop(1, '#EFF4EE');
        ctx.fillStyle = lightGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // Update click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += 340 * dt;
        r.alpha = Math.max(0, 0.45 * (1 - r.radius / r.maxRadius));
        if (r.radius >= r.maxRadius) {
          ripples.splice(i, 1);
        }
      }

      // 2. Interactive Botanical Leaf Venation Lattice
      const influenceRadius = 230;
      const scrollParallax = (scrollY % 1200) * 0.04;

      veins.forEach((rib) => {
        const swayX = reducedMotion ? 0 : Math.sin(timeSec * 0.55 + rib.phase) * 10;
        const swayY = reducedMotion ? 0 : Math.cos(timeSec * 0.42 + rib.phase) * 7;

        // Draw primary midrib
        ctx.beginPath();
        ctx.moveTo(rib.x0, rib.y0 - scrollParallax * 0.5);
        ctx.quadraticCurveTo(
          rib.cx + swayX,
          rib.cy + swayY - scrollParallax * 0.5,
          rib.x1 + swayX * 1.4,
          rib.y1 + swayY * 1.4 - scrollParallax * 0.5
        );
        ctx.strokeStyle = darkMode
          ? 'rgba(52, 211, 153, 0.14)'
          : 'rgba(31, 122, 76, 0.07)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Update & draw secondary arcuate lateral veins
        rib.laterals.forEach((lat) => {
          const origin = quadPoint(
            rib.x0,
            rib.y0 - scrollParallax * 0.5,
            rib.cx + swayX,
            rib.cy + swayY - scrollParallax * 0.5,
            rib.x1 + swayX * 1.4,
            rib.y1 + swayY * 1.4 - scrollParallax * 0.5,
            lat.startT
          );

          let maxProximity = 0;

          lat.points.forEach((pt, idx) => {
            if (idx === 0) {
              pt.x = origin.x;
              pt.y = origin.y;
              return;
            }
            const targetX = pt.baseX + swayX * (0.7 + idx * 0.12);
            const targetY = pt.baseY + swayY * (0.7 + idx * 0.12) - scrollParallax * 0.5;

            if (!reducedMotion) {
              const dx = pt.x - pointer.smoothX;
              const dy = pt.y - pointer.smoothY;
              const dist = Math.hypot(dx, dy);

              if (dist < influenceRadius && dist > 1) {
                const force = (1 - dist / influenceRadius) * 1.15;
                maxProximity = Math.max(maxProximity, 1 - dist / influenceRadius);
                pt.vx += ((dx / dist) * force * 24 + pointer.vx * force * 0.35) * dt;
                pt.vy += ((dy / dist) * force * 24 + pointer.vy * force * 0.35) * dt;
              }

              // Ripple interaction
              ripples.forEach((rp) => {
                const rdx = pt.x - rp.x;
                const rdy = pt.y - rp.y;
                const rdist = Math.hypot(rdx, rdy);
                const band = Math.abs(rdist - rp.radius);
                if (band < 48 && rdist > 1) {
                  const push = (1 - band / 48) * rp.alpha * 38;
                  maxProximity = Math.max(maxProximity, (1 - band / 48) * 0.85);
                  pt.vx += (rdx / rdist) * push * dt;
                  pt.vy += (rdy / rdist) * push * dt;
                }
              });

              // Spring back to organic base
              pt.vx += (targetX - pt.x) * 6.5 * dt;
              pt.vy += (targetY - pt.y) * 6.5 * dt;
              pt.vx *= 0.88;
              pt.vy *= 0.88;
              pt.x += pt.vx;
              pt.y += pt.vy;
            } else {
              pt.x = targetX;
              pt.y = targetY;
            }
          });

          ctx.beginPath();
          ctx.moveTo(lat.points[0].x, lat.points[0].y);
          for (let p = 1; p < lat.points.length; p++) {
            const prev = lat.points[p - 1];
            const curr = lat.points[p];
            const mx = (prev.x + curr.x) * 0.5;
            const my = (prev.y + curr.y) * 0.5;
            ctx.quadraticCurveTo(prev.x, prev.y, mx, my);
          }
          const lastPt = lat.points[lat.points.length - 1];
          ctx.lineTo(lastPt.x, lastPt.y);

          if (darkMode) {
            const alpha = 0.08 + maxProximity * 0.34;
            ctx.strokeStyle = `rgba(${palette.veinRgb}, ${alpha.toFixed(3)})`;
          } else {
            const alpha = 0.045 + maxProximity * 0.12;
            ctx.strokeStyle = `rgba(31, 122, 76, ${alpha.toFixed(3)})`;
          }
          ctx.lineWidth = 0.85 + maxProximity * 0.9;
          ctx.stroke();
        });
      });

      // 3. Layered Interactive Botanical Leaves (Monstera, Lanceolate, Fern)
      const darkFills = palette.darkFills;
      const darkVeinStrokes = palette.darkVeinStrokes;
      const lightFills = [
        'rgba(31, 122, 76, 0.045)',
        'rgba(19, 60, 43, 0.04)',
        'rgba(45, 145, 92, 0.04)',
        'rgba(31, 122, 76, 0.05)',
      ];
      const lightVeinStrokes = [
        'rgba(31, 122, 76, 0.09)',
        'rgba(19, 60, 43, 0.08)',
        'rgba(31, 122, 76, 0.1)',
        'rgba(31, 122, 76, 0.08)',
      ];

      leaves.forEach((leaf) => {
        const baseX = leaf.nx * width;
        const baseY = leaf.ny * height - ((scrollY * leaf.depth * 0.08) % (height * 0.25));

        const harmonicSway = reducedMotion
          ? 0
          : Math.sin(timeSec * leaf.swaySpeed + leaf.phase) * leaf.swayAmp;

        if (!reducedMotion) {
          const dx = baseX - pointer.smoothX;
          const dy = baseY - pointer.smoothY;
          const dist = Math.hypot(dx, dy);
          const leafRadius = 260;

          if (dist < leafRadius && dist > 1) {
            const factor = (1 - dist / leafRadius) * leaf.depth;
            const torque = (pointer.vx * 0.0022 - pointer.vy * 0.0014) * factor;
            leaf.angleVel += (torque + (dx > 0 ? 0.14 : -0.14) * factor) * dt;
            leaf.vx += (dx / dist) * factor * 24 * dt;
            leaf.vy += (dy / dist) * factor * 24 * dt;
          }

          ripples.forEach((rp) => {
            const rdx = baseX - rp.x;
            const rdy = baseY - rp.y;
            const rdist = Math.hypot(rdx, rdy);
            const band = Math.abs(rdist - rp.radius);
            if (band < 60 && rdist > 1) {
              const pulse = (1 - band / 60) * rp.alpha * leaf.depth;
              leaf.angleVel += (rdx > 0 ? 1 : -1) * pulse * 2.2 * dt;
              leaf.vx += (rdx / rdist) * pulse * 48 * dt;
              leaf.vy += (rdy / rdist) * pulse * 48 * dt;
            }
          });

          // Spring restitution
          leaf.angleVel += -leaf.angleOffset * 5.2 * dt;
          leaf.angleVel *= 0.91;
          leaf.angleOffset += leaf.angleVel;

          leaf.vx += -leaf.offsetX * 5.2 * dt;
          leaf.vy += -leaf.offsetY * 5.2 * dt;
          leaf.vx *= 0.9;
          leaf.vy *= 0.9;
          leaf.offsetX += leaf.vx;
          leaf.offsetY += leaf.vy;
        }

        const scaleFactor = Math.max(0.72, Math.min(1.22, width / 1380));
        const finalSize = leaf.size * scaleFactor;
        const fill = darkMode ? darkFills[leaf.hueIndex] : lightFills[leaf.hueIndex];
        const veinStroke = darkMode
          ? darkVeinStrokes[leaf.hueIndex]
          : lightVeinStrokes[leaf.hueIndex];

        ctx.save();
        ctx.translate(baseX + leaf.offsetX, baseY + leaf.offsetY);
        ctx.rotate(leaf.baseAngle + harmonicSway + leaf.angleOffset);
        ctx.globalAlpha = darkMode ? 0.55 + leaf.depth * 0.45 : 0.85;

        if (leaf.species === 'monstera') {
          drawMonsteraLeaf(ctx, finalSize, fill, veinStroke);
        } else if (leaf.species === 'fern') {
          drawFernFrond(ctx, finalSize, fill, veinStroke);
        } else {
          drawLanceolateLeaf(ctx, finalSize, fill, veinStroke);
        }

        ctx.restore();
      });

      // 4. Drifting Canopy Dew Motes (Dark Canopy & Subtle Light Mode)
      if (!reducedMotion) {
        motes.forEach((m) => {
          m.x += m.vx + Math.sin(timeSec * 0.7 + m.phase) * 0.14;
          m.y += m.vy;

          // Gentle swirl near cursor
          const dx = m.x - pointer.smoothX;
          const dy = m.y - pointer.smoothY;
          const dist = Math.hypot(dx, dy);
          if (dist < 140 && dist > 1) {
            m.x += (dx / dist) * 0.65;
            m.y += (dy / dist) * 0.45;
          }

          if (m.y < -10) {
            m.y = height + 10;
            m.x = Math.random() * width;
          }
          if (m.x < -10) m.x = width + 10;
          if (m.x > width + 10) m.x = -10;

          const twinkle = 0.65 + 0.35 * Math.sin(timeSec * 1.4 + m.phase);
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.radius, 0, Math.PI * 2);
          ctx.fillStyle = darkMode
            ? `rgba(${palette.moteRgb}, ${(m.alpha * twinkle).toFixed(3)})`
            : `rgba(31, 122, 76, ${(m.alpha * 0.35 * twinkle).toFixed(3)})`;
          ctx.fill();
        });
      }

      // 5. Render Click Ripples
      ripples.forEach((rp) => {
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.strokeStyle = darkMode
          ? `rgba(${palette.veinRgb}, ${rp.alpha.toFixed(3)})`
          : `rgba(31, 122, 76, ${(rp.alpha * 0.45).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      });

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        window.cancelAnimationFrame(rafId);
      } else if (!reducedMotion) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);

    if (reducedMotion) {
      drawFrame(performance.now());
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibility);
      mediaQuery.removeEventListener('change', handleMotionChange);
    };
  }, [darkMode, interactiveMotion, canopyPreset, leafDensity]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
