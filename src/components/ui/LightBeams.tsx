'use client';
import { motion } from 'framer-motion';
import { useEffect, useRef } from 'react';

export function LightBeams() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const beams = [
      { x: 0.2, angle: 0.3, color: 'rgba(113,56,255,0.08)', speed: 0.3 },
      { x: 0.5, angle: -0.2, color: 'rgba(0,200,255,0.06)', speed: -0.2 },
      { x: 0.8, angle: 0.4, color: 'rgba(255,45,120,0.05)', speed: 0.4 },
      { x: 0.35, angle: -0.35, color: 'rgba(157,78,221,0.07)', speed: -0.3 },
    ];

    let time = 0;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      time += 0.005;

      beams.forEach((beam) => {
        const angle = beam.angle + Math.sin(time * beam.speed) * 0.3;
        const x = canvas.width * beam.x;
        const length = canvas.height * 2.5;

        ctx.save();
        ctx.translate(x, 0);
        ctx.rotate(angle);

        const gradient = ctx.createLinearGradient(0, 0, 0, length);
        gradient.addColorStop(0, beam.color);
        gradient.addColorStop(0.5, beam.color.replace(/[\d.]+\)$/, '0.02)'));
        gradient.addColorStop(1, 'transparent');

        ctx.fillStyle = gradient;
        ctx.fillRect(-40, 0, 80, length);
        ctx.restore();
      });

      rafRef.current = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 0 }}
    />
  );
}

export function NeonParticles() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" style={{ zIndex: 0 }}>
      {Array.from({ length: 8 }).map((_, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full"
          style={{
            width: Math.random() * 4 + 2,
            height: Math.random() * 4 + 2,
            background: ['#7138FF', '#00C8FF', '#FF2D78', '#9D4EDD'][i % 4],
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
            filter: 'blur(1px)',
          }}
          animate={{
            y: [0, -30, 0],
            opacity: [0.4, 1, 0.4],
            scale: [1, 1.5, 1],
          }}
          transition={{
            duration: 3 + Math.random() * 3,
            repeat: Infinity,
            delay: Math.random() * 3,
          }}
        />
      ))}
    </div>
  );
}
