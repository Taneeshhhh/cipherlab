import { useEffect, useRef, type RefObject } from 'react';
import { modPow } from '../../crypto/numberTheory';
import { residueExample } from './residueExample';

const openingDuration = 2_550;
const fullTurn = Math.PI * 2;
const glyphs = ['0', '1', '⊕', '≡', 'φ', 'λ', 'xⁿ', 'gᵏ', 'mod', '17', '0x', '61', '53', '256', '3233'];
const pigmentTokens = ['--scene-primary', '--scene-secondary', '--scene-depth', '--scene-highlight'];
const { base, modulus } = residueExample;
const cycle = Array.from({ length: Number(modulus - 1n) }, (_, exponent) => (
  Number(modPow(base, BigInt(exponent), modulus))
));
const orbit = [...cycle, cycle[0]];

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
    pigment: index % 11 === 0 ? 3 : index % 3,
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
    let pigments: string[] = [];
    let sceneOpacity = 1;

    function readPalette() {
      const theme = getComputedStyle(document.documentElement);
      pigments = pigmentTokens.map((token) => theme.getPropertyValue(token).trim());
      sceneOpacity = Number(theme.getPropertyValue('--scene-opacity'));
      paint();
    }

    function paint() {
      if (!canvas || !context || width === 0 || height === 0) return;

      const reduced = motionPreference.matches;
      const progress = reduced ? 1 : clamp(elapsed / openingDuration);
      const ambientTime = reduced ? 0 : Math.max(0, elapsed - openingDuration);
      const convergence = progress * progress * (3 - 2 * progress);
      const count = small ? 44 : modestHardware ? 64 : particles.length;
      canvas.dataset.phase = reduced ? 'static' : progress < 1 ? 'opening' : 'ambient';
      canvas.dataset.particles = String(count);
      context.clearRect(0, 0, width, height);

      if (!reduced && !small) {
        pointer.easedX += (pointer.x - pointer.easedX) * 0.085;
        pointer.easedY += (pointer.y - pointer.easedY) * 0.085;
      }

      // Partial arcs sit outside the dial so the residue diagram stays the main figure.
      context.strokeStyle = pigments[0];
      context.lineWidth = 0.75;
      for (let index = 0; index < 3; index++) {
        context.globalAlpha = sceneOpacity * (0.23 - index * 0.05) * (0.3 + convergence * 0.7);
        context.beginPath();
        const start = 0.32 + index * 1.81;
        context.ellipse(
          focalX, focalY, radius * (1.54 + index * 0.26), radius * (1.35 + index * 0.22),
          0, start, start + (1.13 + index * 0.21) * (0.18 + convergence * 0.82),
        );
        context.stroke();
      }

      // The decorative scaffold follows the same computed multiplication orbit as the dial.
      context.globalAlpha = sceneOpacity * (small ? 0.11 : 0.19) * convergence;
      context.beginPath();
      orbit.forEach((value, index) => {
        const angle = (value - 1) * fullTurn / cycle.length - Math.PI / 2;
        const x = focalX + Math.cos(angle) * radius * 1.52;
        const y = focalY + Math.sin(angle) * radius * 1.52;
        if (index) context.lineTo(x, y);
        else context.moveTo(x, y);
      });
      context.stroke();

      context.textAlign = 'center';
      context.textBaseline = 'middle';
      for (let index = 0; index < count; index++) {
        const particle = particles[index];
        const arrival = reduced ? 1 : clamp((elapsed - particle.delay) / (openingDuration - particle.delay));
        const settle = arrival * arrival * (3 - 2 * arrival);
        const direction = particle.bearing - Math.PI / 2;
        const drift = ambientTime / (4_400 + particle.depth * 5_600);
        const offsetX = Math.sin(drift + particle.phase) * (5 + particle.depth * 8);
        const offsetY = Math.cos(drift * 0.89 + particle.phase) * (3 + particle.depth * 7);
        const endX = focalX + Math.cos(direction) * radius * particle.radius * 1.32 + offsetX;
        const endY = focalY + Math.sin(direction) * radius * particle.radius + offsetY;
        const startX = width * (particle.x * 1.1 - 0.05);
        const startY = height * (particle.y * 1.1 - 0.05);
        const curve = Math.sin(Math.PI * settle) * (particle.depth - 0.5) * radius * 0.5;
        const parallax = reduced || small ? 0 : 3 + particle.depth * 7;
        const x = startX + (endX - startX) * settle + curve + pointer.easedX * parallax;
        const y = startY + (endY - startY) * settle - curve / 2 + pointer.easedY * parallax;
        const titleMask = small
          ? 0.14 + 0.86 * clamp((y - focalY + radius * 1.6) / (radius * 0.82))
          : 0.14 + 0.86 * clamp((x - width * 0.39) / (width * 0.27));
        const distance = Math.hypot(x - focalX, y - focalY) / radius;
        const dialMask = 0.16 + 0.84 * clamp((distance - 1.08) / 0.27);
        const presence = reduced ? 0.53 : clamp((elapsed - particle.delay) / 420) * (1 - convergence * 0.46);
        const foreground = particle.pigment === 3 ? 0.67 : 1;
        context.globalAlpha = sceneOpacity * (0.37 + particle.depth * 0.57) * presence
          * titleMask * (1 - convergence * (1 - dialMask)) * foreground;
        context.fillStyle = pigments[particle.pigment];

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
    const themeObserver = new MutationObserver(readPalette);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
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

    readPalette();
    measure();
    onMotionChange();

    return () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      resize.disconnect();
      themeObserver.disconnect();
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
