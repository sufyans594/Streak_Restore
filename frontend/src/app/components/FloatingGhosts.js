'use client';

import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';

const GHOST_PATH = "M12 2a6.93 6.93 0 0 0-7 6.88c0 1.76.62 3 1.14 4.09-.64.71-1.32 1.34-1.92 2.65-.63 1.38-.63 2.7.22 3.19.98.56 2.56-.27 3.93-1.12.87.67 2.05 1.13 3.63 1.13s2.76-.46 3.63-1.13c1.37.85 2.95 1.68 3.93 1.12.85-.49.85-1.81.22-3.19-.6-1.31-1.28-1.94-1.92-2.65.52-1.09 1.14-2.33 1.14-4.09A6.93 6.93 0 0 0 12 2z";

export default function FloatingGhosts() {
  const containerRef = useRef(null);

  useGSAP(() => {
    const ghosts = gsap.utils.toArray('.bg-ghost');
    
    ghosts.forEach((ghost, i) => {
      // 1. Initial random placement across the screen coordinates
      gsap.set(ghost, {
        x: () => Math.random() * window.innerWidth * 0.8,
        y: () => Math.random() * window.innerHeight * 0.8,
        rotation: () => Math.random() * 360,
      });

      // 2. Slow continuous float drift loop
      gsap.to(ghost, {
        x: () => `+=${(Math.random() - 0.5) * 400}`,
        y: () => `+=${(Math.random() - 0.5) * 400}`,
        rotation: () => `+=${(Math.random() - 0.5) * 720}`,
        duration: () => 18 + Math.random() * 15,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
      });

      // 3. Subtle hover reaction if mouse gets close (optional premium micro-interaction)
      // We can make them pulse slightly
      gsap.to(ghost, {
        scale: () => 0.85 + Math.random() * 0.3,
        duration: 3 + Math.random() * 3,
        repeat: -1,
        yoyo: true,
        ease: 'power1.inOut'
      });
    });
  }, { scope: containerRef });

  return (
    <div 
      ref={containerRef} 
      className="floating-ghosts-container" 
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 0, // Behind page text, but on top of base artwork
        overflow: 'hidden'
      }}
    >
      {/* 4 Floating low-opacity minimalist Snapchat ghosts */}
      {[1, 2, 3, 4].map((num) => {
        const sizes = [50, 75, 100, 60];
        const opacities = [0.03, 0.05, 0.04, 0.06];
        const colors = ['var(--color-primary)', 'var(--color-text)', 'var(--color-primary)', 'var(--color-text)'];
        
        return (
          <svg
            key={num}
            className="bg-ghost"
            style={{
              position: 'absolute',
              width: `${sizes[num - 1]}px`,
              height: `${sizes[num - 1]}px`,
              opacity: opacities[num - 1],
              color: colors[num - 1],
              transition: 'opacity 0.5s ease',
              willChange: 'transform'
            }}
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d={GHOST_PATH} />
          </svg>
        );
      })}
    </div>
  );
}
