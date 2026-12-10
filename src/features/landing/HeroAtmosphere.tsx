import { useEffect, useRef, type RefObject } from 'react';
import { modPow } from '../../crypto/numberTheory';
import { residueExample } from './residueExample';

const openingDuration = 2_550;
const fullTurn = Math.PI * 2;
const glyphs = ['0', '1', '+', '⊕', '≡', 'φ', 'xⁿ', 'gᵏ', 'mod', '17', '0x', '∴', '01', '·'];
const ink = ['#367D8A', '#285F6B', '#133336', '#FFFFFF'];
const { base, modulus } = residueExample;
const cycle = Array.from({ length: Number(modulus - 1n) }, (_, exponent) => (
  Number(modPow(base, BigInt(exponent), modulus))
));

function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

function makeParticles() {
  let seed = 0xc1f3a9;
  function next() {
    seed = (Math.imul(seed, 1_664_525) + 1_013_904_223) >>> 0;
    return seed / 2 ** 32;
  }

  return Array.from({ length: 112 }, (_, index) => ({
    glyph: glyphs[Math.floor(next() * glyphs.length)],
    x: next(),
    y: next(),
    depth: next(),
    bearing: (cycle[index % cycle.length] - 1) * fullTurn / cycle.length + (next() - 0.5) * 0.23,
    radius: 1.23 + next() * 0.94,
    delay: next() * 520,
    phase: next() * fullTurn,
    color: index % 15 === 0 ? ink[3] : ink[index % 3],
    mark: index % 5 === 0,
  }));
}

const particles = makeParticles();

interface HeroAtmosphereProps {
  target: RefObject<HTMLDivElement | null>;
  paused?: boolean;
}

export function HeroAtmosphere({ target, paused = false }: HeroAtmosphereProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pauseAnimation = useRef<(value: boolean) => void>(() => undefined);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const figure = target.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !host || !figure || !context) return;

    const plot = figure.querySelector('.residue-plot') ?? figure;
    const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const modestHardware = navigator.hardwareConcurrency > 0 && navigator.hardwareConcurrency <= 4;
    const pointer = { x: 0, y: 0, easedX: 0, easedY: 0 };
    let width = 0;
    let height = 0;
    let focalX = 0;
    let focalY = 0;
    let radius = 0;
    let small = false;
    let elapsed = 0;
    let frame: number | undefined;
    let previousTime: number | undefined;
    let previousPaint = -Infinity;
    let visible = !('IntersectionObserver' in window);
    let userPaused = false;

    function paint() {
      if (!canvas || !context || width === 0 || height === 0) return;

      const reduced = motionPreference.matches;
      const progress = reduced ? 1 : clamp(elapsed / openingDuration);
      const ambientTime = reduced ? 0 : Math.max(0, elapsed - openingDuration);
      const convergence = progress * progress * (3 - 2 * progress);
      const count = small ? 48 : modestHardware ? 64 : particles.length;
      canvas.dataset.phase = reduced ? 'static' : progress < 1 ? 'opening' : 'ambient';
      context.clearRect(0, 0, width, height);

      if (!reduced && !small) {
        pointer.easedX += (pointer.x - pointer.easedX) * 0.085;
        pointer.easedY += (pointer.y - pointer.easedY) * 0.085;
      }

      // Partial arcs sit outside the dial so the residue diagram stays the main figure.
      context.strokeStyle = ink[0];
      context.lineWidth = 0.75;
      for (let index = 0; index < 3; index++) {
        context.globalAlpha = (0.2 - index * 0.04) * (0.3 + convergence * 0.7);
        context.beginPath();
        const start = 0.32 + index * 1.81;
        context.ellipse(
          focalX, focalY, radius * (1.54 + index * 0.26), radius * (1.35 + index * 0.22),
          0, start, start + (1.13 + index * 0.21) * (0.18 + convergence * 0.82),
        );
        context.stroke();
      }

      context.textAlign = 'center';
      context.textBaseline = 'middle';
      for (let index = 0; index < count; index++) {
        const particle = particles[index];
        const arrival = reduced ? 1 : clamp((elapsed - particle.delay) / (openingDuration - particle.delay));
        const settle = arrival * arrival * (3 - 2 * arrival);
        const direction = particle.bearing - Math.PI / 2;
        const drift = ambientTime / (7_200 + particle.depth * 6_800);
        const offsetX = Math.sin(drift + particle.phase) * (3 + particle.depth * 5);
        const offsetY = Math.cos(drift * 0.89 + particle.phase) * (2 + particle.depth * 4);
        const endX = focalX + Math.cos(direction) * radius * particle.radius * 1.32 + offsetX;
        const endY = focalY + Math.sin(direction) * radius * particle.radius + offsetY;
        const startX = width * (particle.x * 1.1 - 0.05);
        const startY = height * (particle.y * 1.1 - 0.05);
        const curve = Math.sin(Math.PI * settle) * (particle.depth - 0.5) * radius * 0.5;
        const parallax = reduced || small ? 0 : 3 + particle.depth * 7;
        const x = startX + (endX - startX) * settle + curve + pointer.easedX * parallax;
        const y = startY + (endY - startY) * settle - curve / 2 + pointer.easedY * parallax;
        const textMask = small
          ? 0.14 + 0.86 * clamp((y - focalY + radius * 1.6) / (radius * 0.82))
          : 0.14 + 0.86 * clamp((x - width * 0.39) / (width * 0.27));
        const presence = reduced ? 0.62 : (0.25 + 0.75 * clamp(arrival * 6)) * (1 - convergence * 0.48);
        const foreground = particle.color === ink[3] ? 0.63 : 1;
        context.globalAlpha = (0.36 + particle.depth * 0.58) * presence * textMask * foreground;
        context.fillStyle = particle.color;

        if (particle.mark) {
          const size = 0.75 + particle.depth * 1.15;
          context.fillRect(x, y, size, size);
        } else {
          const flyby = index % 7 === 0 ? Math.sin(Math.PI * settle) * (small ? 7 : 15) : 0;
          const size = 9 + Math.round(particle.depth * (small ? 3 : 9) + flyby);
          context.font = `${size}px "IBM Plex Mono", monospace`;
          context.fillText(particle.glyph, x, y);
        }
      }

      context.globalAlpha = 1;
    }

    function measure() {
      if (!canvas || !context) return;
      const bounds = canvas.getBoundingClientRect();
      const focalBounds = plot.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      width = bounds.width;
      height = bounds.height;
      small = width <= 700;
      focalX = focalBounds.left - bounds.left + focalBounds.width / 2;
      focalY = focalBounds.top - bounds.top + focalBounds.height / 2;
      radius = Math.max(1, Math.min(focalBounds.width, focalBounds.height) * 0.354);
      const pixels = Math.min(window.devicePixelRatio || 1, small || modestHardware ? 1.25 : 1.75);
      canvas.width = Math.round(width * pixels);
      canvas.height = Math.round(height * pixels);
      context.setTransform(pixels, 0, 0, pixels, 0, 0);
      paint();
    }

    function animate(time: number) {
      elapsed += previousTime === undefined ? 0 : Math.min(time - previousTime, 60);
      previousTime = time;
      const frameInterval = elapsed < openingDuration ? 0 : 1_000 / (small || modestHardware ? 18 : 24);
      if (time - previousPaint >= frameInterval) {
        paint();
        previousPaint = time;
      }
      frame = window.requestAnimationFrame(animate);
    }

    function syncPlayback() {
      if (!canvas) return;
      const shouldPlay = visible && !document.hidden && !motionPreference.matches && !userPaused;
      if (shouldPlay && frame === undefined) {
        frame = window.requestAnimationFrame(animate);
      } else if (!shouldPlay && frame !== undefined) {
        window.cancelAnimationFrame(frame);
        frame = undefined;
        previousTime = undefined;
      }
      canvas.dataset.running = String(shouldPlay);
    }

    function onMotionChange() {
      if (motionPreference.matches) elapsed = openingDuration;
      syncPlayback();
      paint();
    }

    function onPointerMove(event: PointerEvent) {
      if (!canvas || small || !finePointer.matches || motionPreference.matches || event.pointerType !== 'mouse') return;
      const bounds = canvas.getBoundingClientRect();
      pointer.x = (event.clientX - bounds.left) / bounds.width - 0.5;
      pointer.y = (event.clientY - bounds.top) / bounds.height - 0.5;
    }

    function onPointerLeave() {
      pointer.x = 0;
      pointer.y = 0;
    }

    const intersection = typeof IntersectionObserver === 'undefined' ? undefined : new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    const resize = new ResizeObserver(measure);
    resize.observe(canvas);
    resize.observe(plot);
    intersection?.observe(host);
    document.addEventListener('visibilitychange', syncPlayback);
    host.addEventListener('pointermove', onPointerMove, { passive: true });
    host.addEventListener('pointerleave', onPointerLeave);
    motionPreference.addEventListener('change', onMotionChange);
    pauseAnimation.current = (value) => {
      userPaused = value;
      syncPlayback();
    };

    measure();
    onMotionChange();

    return () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      resize.disconnect();
      intersection?.disconnect();
      document.removeEventListener('visibilitychange', syncPlayback);
      host.removeEventListener('pointermove', onPointerMove);
      host.removeEventListener('pointerleave', onPointerLeave);
      motionPreference.removeEventListener('change', onMotionChange);
      canvas.dataset.running = 'false';
      pauseAnimation.current = () => undefined;
    };
  }, [target]);

  useEffect(() => {
    pauseAnimation.current(paused);
  }, [paused, target]);

  return <canvas ref={canvasRef} className="hero-atmosphere" aria-hidden="true" data-phase="opening" data-running="false" />;
}
