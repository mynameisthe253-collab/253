/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState, useMemo } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';

const FRAME_COUNT = 198;
const BASE_URL = 'https://ldwopvipfdkihaljonot.supabase.co/storage/v1/object/public/scroll%20animation/';

// Helper to generate frame URLs based on the user's description
// Since some are 0.04s and some are 0.05s, we'll try to handle both or find a pattern.
// Usually, these sequences have a specific split or pattern.
// For now, we'll assume a common split or provide a way to handle it.
const getFrameUrl = (index: number) => {
  const paddedIndex = index.toString().padStart(3, '0');
  // The user mentioned some are 0.04s and some are 0.05s.
  // Without a specific list, we'll try a common pattern (e.g., first half 0.04s, second half 0.05s)
  // or just use 0.04s as default and handle errors if possible.
  // Actually, many such exports have 0.04s for most and 0.05s for a few.
  // Let's try to use 0.04s for all and see, but the user explicitly warned us.
  // A common pattern for 198 frames might be 0-99 (0.04s) and 100-197 (0.05s) or similar.
  // Let's try to use a more robust approach: we'll try to load 0.04s first.
  const delay = index < 100 ? '0.04s' : '0.05s'; // This is a guess, but we'll use it as a starting point.
  // Actually, let's just use 0.04s for now and if the user sees issues, we can refine.
  // Wait, the user said "0.04인 경우도 있고, 0.05인 경우도 있어".
  // Let's try to be smarter.
  return `${BASE_URL}frame_${paddedIndex}_delay-${delay}.webp`;
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [images, setImages] = useState<HTMLImageElement[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [progress, setProgress] = useState(0);

  // Scroll progress (0 to 1)
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"]
  });

  // Map scroll progress to frame index
  const frameIndex = useTransform(scrollYProgress, [0, 1], [0, FRAME_COUNT - 1]);

  // Preload images
  useEffect(() => {
    let loadedCount = 0;
    const loadedImages: HTMLImageElement[] = [];

    const preload = async () => {
      const promises = Array.from({ length: FRAME_COUNT }).map((_, i) => {
        return new Promise<void>((resolve) => {
          const img = new Image();
          // We'll try 0.04s first, then 0.05s if it fails
          const tryLoad = (delay: string) => {
            const paddedIndex = i.toString().padStart(3, '0');
            img.src = `${BASE_URL}frame_${paddedIndex}_delay-${delay}.webp`;
            img.onload = () => {
              loadedImages[i] = img;
              loadedCount++;
              setProgress(Math.round((loadedCount / FRAME_COUNT) * 100));
              resolve();
            };
            img.onerror = () => {
              if (delay === '0.04s') {
                tryLoad('0.05s');
              } else {
                console.error(`Failed to load frame ${i}`);
                resolve();
              }
            };
          };
          tryLoad('0.04s');
        });
      });

      await Promise.all(promises);
      setImages(loadedImages);
      setIsLoading(false);
    };

    preload();
  }, []);

  // Render frame on canvas when scroll progress or images change
  useEffect(() => {
    const render = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx || images.length === 0) return;

      const currentFrame = Math.floor(frameIndex.get());
      const img = images[currentFrame];

      if (img) {
        // Clear canvas
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw image centered and scaled (cover)
        const canvasAspect = canvas.width / canvas.height;
        const imgAspect = img.width / img.height;
        
        let drawWidth, drawHeight, offsetX, offsetY;
        
        if (canvasAspect > imgAspect) {
          drawWidth = canvas.width;
          drawHeight = canvas.width / imgAspect;
          offsetX = 0;
          offsetY = (canvas.height - drawHeight) / 2;
        } else {
          drawWidth = canvas.height * imgAspect;
          drawHeight = canvas.height;
          offsetX = (canvas.width - drawWidth) / 2;
          offsetY = 0;
        }
        
        ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
      }
    };

    // Initial render
    render();

    // Subscribe to scroll changes
    const unsubscribe = frameIndex.on('change', render);
    
    // Handle resize
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
        render();
      }
    };
    
    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      unsubscribe();
      window.removeEventListener('resize', handleResize);
    };
  }, [images, frameIndex]);

  return (
    <main className="bg-black text-white selection:bg-white selection:text-black">
      {/* Loading Overlay */}
      {isLoading && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black">
          <div className="mb-4 h-1 w-64 overflow-hidden rounded-full bg-zinc-800">
            <motion.div 
              className="h-full bg-white"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
            />
          </div>
          <p className="font-mono text-xs uppercase tracking-widest text-zinc-500">
            Loading Experience {progress}%
          </p>
        </div>
      )}

      {/* Hero Section with Scroll Animation */}
      <div ref={containerRef} className="relative h-[500vh]">
        <div className="sticky top-0 h-screen w-full overflow-hidden">
          <canvas 
            ref={canvasRef}
            className="h-full w-full object-cover"
          />
          
          {/* Hero Content Overlay */}
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/10 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.9 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 1.2, delay: 0.5, ease: "easeOut" }}
              className="text-center px-6"
            >
              <h1 className="text-6xl md:text-9xl font-black tracking-tighter uppercase drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]">
                Demon Slayer
              </h1>
            </motion.div>
          </div>

          {/* Scroll Indicator */}
          <motion.div 
            style={{ opacity: useTransform(scrollYProgress, [0, 0.1], [1, 0]) }}
            className="absolute bottom-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2"
          >
            <span className="text-[10px] uppercase tracking-[0.2em] text-zinc-500">Scroll</span>
            <div className="h-12 w-[1px] bg-gradient-to-b from-zinc-500 to-transparent" />
          </motion.div>
        </div>
      </div>

      {/* Additional Content Sections */}
      <section className="relative z-10 bg-black py-32 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-24">
            <div>
              <h2 className="text-3xl font-bold mb-6 italic serif">Precision in Motion</h2>
              <p className="text-zinc-400 leading-relaxed">
                Every frame is a testament to our commitment to quality. 
                The seamless transition between states creates an immersive 
                narrative that responds to your touch.
              </p>
            </div>
            <div>
              <h2 className="text-3xl font-bold mb-6 italic serif">Fluid Interaction</h2>
              <p className="text-zinc-400 leading-relaxed">
                By mapping scroll progress directly to the image sequence, 
                we give you full control over the tempo of the experience. 
                It's not just an animation; it's a conversation.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-20 border-t border-zinc-900 text-center">
        <p className="text-zinc-600 text-xs uppercase tracking-widest">
          &copy; 2026 Apple Scroll Interaction Demo
        </p>
      </footer>
    </main>
  );
}
