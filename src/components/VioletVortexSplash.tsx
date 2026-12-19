"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen } from "lucide-react";

interface VioletVortexSplashProps {
  onComplete: () => void;
}

const PURPLE_PALETTE = [
  [124, 58, 237],  // violet-600
  [147, 51, 234],  // purple-600
  [168, 85, 247],  // purple-500
  [192, 132, 252], // purple-400
  [216, 180, 254], // purple-300
  [139, 92, 246],  // violet-500
  [233, 213, 255], // purple-200
];

export default function VioletVortexSplash({ onComplete }: VioletVortexSplashProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<"particles" | "icon" | "fadeout">("particles");

  // 0.0s - 0.7s: Cosmic purple particle field
  // 0.7s - 2.5s: ReadFlow icon rises in the center
  // 2.5s - 3.4s: Icon + particles dissolve together into Login
  useEffect(() => {
    const t1 = setTimeout(() => setPhase("icon"), 700);
    const t2 = setTimeout(() => setPhase("fadeout"), 2500);
    const t3 = setTimeout(() => onComplete(), 3400);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [onComplete]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    interface StarParticle {
      x: number;
      y: number;
      z: number;
      pz: number;
      size: number;
      color: number[];
      twinkleOffset: number;
      twinkleSpeed: number;
      isBokeh: boolean;
    }

    let width = 0;
    let height = 0;
    let cx = 0;
    let cy = 0;
    let animationFrameId = 0;
    let tick = 0;
    const particles: StarParticle[] = [];
    const DEPTH = 1000;
    const COUNT = 260;

    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      cx = width * 0.5;
      cy = height * 0.5;
    };

    const createParticle = (randomZ = true): StarParticle => {
      const spread = Math.max(width, height) * 1.1;
      const z = randomZ ? Math.random() * DEPTH + 50 : DEPTH;
      const isBokeh = Math.random() < 0.28;
      return {
        x: (Math.random() - 0.5) * spread,
        y: (Math.random() - 0.5) * spread,
        z,
        pz: z,
        size: isBokeh ? 2.4 + Math.random() * 3.8 : 0.7 + Math.random() * 1.7,
        color: PURPLE_PALETTE[Math.floor(Math.random() * PURPLE_PALETTE.length)],
        twinkleOffset: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.02 + Math.random() * 0.04,
        isBokeh,
      };
    };

    resize();
    for (let i = 0; i < COUNT; i++) {
      particles.push(createParticle(true));
    }

    const render = () => {
      tick++;

      // Deep midnight-indigo base matching cosmic UI
      ctx.fillStyle = "#070714";
      ctx.fillRect(0, 0, width, height);

      // Subtle purple nebula wash in the center
      const bgGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(width, height) * 0.55);
      bgGlow.addColorStop(0, "rgba(88, 28, 135, 0.22)");
      bgGlow.addColorStop(0.5, "rgba(49, 20, 95, 0.08)");
      bgGlow.addColorStop(1, "rgba(7, 7, 20, 0)");
      ctx.fillStyle = bgGlow;
      ctx.fillRect(0, 0, width, height);

      const fov = 420;
      const speed = 2.6;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.pz = p.z;
        p.z -= speed;

        if (p.z <= 12) {
          particles[i] = createParticle(false);
          continue;
        }

        const scale = fov / p.z;
        const sx = cx + p.x * scale;
        const sy = cy + p.y * scale;

        if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) {
          particles[i] = createParticle(false);
          continue;
        }

        const depthAlpha = Math.min(1, (1 - p.z / DEPTH) * 1.35);
        const twinkle = 0.65 + 0.35 * Math.sin(tick * p.twinkleSpeed + p.twinkleOffset);
        const alpha = depthAlpha * twinkle;
        const radius = Math.max(0.5, p.size * scale * 0.55);
        const [r, g, b] = p.color;

        // Soft bokeh halo for depth orbs
        if (p.isBokeh) {
          const glowRadius = radius * 3.8;
          const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, glowRadius);
          grad.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${alpha * 0.75})`);
          grad.addColorStop(0.4, `rgba(${r}, ${g}, ${b}, ${alpha * 0.25})`);
          grad.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sx, sy, glowRadius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Crisp drifting cosmic speck with subtle motion tail
          const prevScale = fov / p.pz;
          const px = cx + p.x * prevScale;
          const py = cy + p.y * prevScale;

          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha * 0.45})`;
          ctx.lineWidth = radius * 0.9;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(sx, sy);
          ctx.stroke();

          ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(sx, sy, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();
    window.addEventListener("resize", resize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-[#070714] transition-opacity duration-900 ease-in-out ${
        phase === "fadeout" ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none"
      />

      {/* Center ReadFlow Icon */}
      <div
        className={`relative z-10 flex flex-col items-center gap-4 transition-all duration-700 ease-out ${
          phase === "icon"
            ? "opacity-100 scale-100"
            : phase === "fadeout"
              ? "opacity-0 scale-105"
              : "opacity-0 scale-90"
        }`}
      >
        <div className="w-20 h-20 rounded-3xl bg-purple-600/85 backdrop-blur-md border border-purple-300/35 text-white flex items-center justify-center shadow-[0_0_55px_rgba(147,51,234,0.65)]">
          <BookOpen className="w-10 h-10" />
        </div>
        <div className="text-center">
          <h1 className="text-3xl font-bold tracking-tight text-white">ReadFlow</h1>
          <p className="text-xs uppercase tracking-[0.25em] text-purple-300/80 mt-1">
            Online Reading Portal
          </p>
        </div>
      </div>

      <button
        onClick={onComplete}
        className="absolute bottom-6 right-6 z-10 text-xs text-purple-200/60 hover:text-white px-3 py-1.5 rounded-full border border-purple-400/25 backdrop-blur-sm cursor-pointer"
      >
        Skip
      </button>
    </div>
  );
}
