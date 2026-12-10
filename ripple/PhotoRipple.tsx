import { useEffect, useRef } from 'react';

type PhotoRippleProps = { src: string; className?: string };

/** A photo-backed ripple layer. Place it behind the clock in a positioned container. */
export function PhotoRipple({ src, className }: PhotoRippleProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const context = ctx;
    const photo = new Image();
    photo.crossOrigin = 'anonymous';
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false, loaded = false, disposed = false;
    let sample = 1;
    let columnIndex = new Int32Array(0), columnWeight = new Float32Array(0);
    const coarsePointer = window.matchMedia("(pointer: coarse)").matches;
    let width = 0, height = 0, cols = 0, rows = 0;
    let current = new Float32Array(0), previous = new Float32Array(0);
    let gx = new Float32Array(0), gy = new Float32Array(0);
    let source: ImageData | null = null, output: ImageData | null = null;
    let frame = 0, rainTimer = 0, lastFrame = 0, accumulated = 0, active = false;
    let pointer: { x: number; y: number } | null = null;
    let initialRipplePending = true;

    function drawPhoto() {
      if (!loaded || !width || !height) return;
      const scale = Math.max(width / photo.naturalWidth, height / photo.naturalHeight);
      const w = photo.naturalWidth * scale, h = photo.naturalHeight * scale;
      context.clearRect(0, 0, width, height);
      context.drawImage(photo, (width - w) / 2, (height - h) / 2, w, h);
      try {
        source = context.getImageData(0, 0, width, height);
        output = context.createImageData(width, height); output.data.set(source.data);
      } catch {
        // Cross-origin images without CORS remain visible, but cannot be sampled.
        source = output = null;
      }
    }
    function resize() {
      const rect = canvas!.getBoundingClientRect();
      sample = Math.min(1, Math.sqrt((coarsePointer ? 44000 : 135000) / Math.max(1, rect.width * rect.height)));
      const w = Math.max(1, Math.round(rect.width*sample)), h = Math.max(1, Math.round(rect.height*sample));
      if (w === width && h === height) return;
      width = canvas!.width = w; height = canvas!.height = h;
      cols = Math.ceil(rect.width / 4) + 2; rows = Math.ceil(rect.height / 4) + 2;
      columnIndex = new Int32Array(width); columnWeight = new Float32Array(width);
      for (let x = 0; x < width; x++) {
        const cell = x / (4 * sample) + 1;
        columnIndex[x] = Math.floor(cell);
        columnWeight[x] = cell - columnIndex[x];
      }
      current = new Float32Array(cols * rows); previous = new Float32Array(cols * rows);
      gx = new Float32Array(cols * rows); gy = new Float32Array(cols * rows);
      active = false; lastFrame = accumulated = 0;
      drawPhoto();
    }
    function impulse(x: number, y: number, strength = 1, radius = 18) {
      if (!source || !visible) return;
      const cx = x / 4 + 1, cy = y / 4 + 1, r = radius / 4;
      for (let yy = Math.max(1, Math.floor(cy-r)); yy <= Math.min(rows-2, Math.ceil(cy+r)); yy++) {
        for (let xx = Math.max(1, Math.floor(cx-r)); xx <= Math.min(cols-2, Math.ceil(cx+r)); xx++) {
          const d = Math.hypot(xx-cx, yy-cy);
          if (d < r) current[yy*cols+xx] += strength * (1 + Math.cos(Math.PI*d/r)) * 0.5;
        }
      }
      active = true;
      scheduleFrame();
    }
    function step() {
      let peak = 0;
      for (let y=1; y<rows-1; y++) for (let x=1; x<cols-1; x++) {
        const i=y*cols+x;
        const n=((current[i-1]+current[i+1]+current[i-cols]+current[i+cols])*0.5-previous[i])*0.985;
        previous[i]=n; peak=Math.max(peak,Math.abs(n), Math.abs(current[i]));
      }
      [current, previous] = [previous, current];
      // Both time slices matter: a nearly flat crossing can still contain velocity.
      
      return peak;
    }
    function render() {
      if (!source || !output) return;
      
      for (let y=1; y<rows-1; y++) for (let x=1; x<cols-1; x++) {
        const i=y*cols+x; gx[i]=(current[i+1]-current[i-1])*0.5; gy[i]=(current[i+cols]-current[i-cols])*0.5;
      }
      const srcData=source.data, dst=output.data;
      for (let y = 0; y < height; y++) {
        const cellY = y / (4 * sample) + 1;
        const row = Math.floor(cellY);
        const ty = cellY - row;
        const offset = row * cols;
        for (let x = 0; x < width; x++) {
        const i = offset + columnIndex[x], tx = columnWeight[x];
        const topX = gx[i] + tx * (gx[i+1] - gx[i]);
        const topY = gy[i] + tx * (gy[i+1] - gy[i]);
        const below = i + cols;
        const dx = topX + ty * (gx[below] + tx * (gx[below+1] - gx[below]) - topX);
        const dy = topY + ty * (gy[below] + tx * (gy[below+1] - gy[below]) - topY);
        const sx=Math.max(0,Math.min(width-1,Math.round(x+dx*5*sample)));
        const sy=Math.max(0,Math.min(height-1,Math.round(y+dy*5*sample)));
        const si=(sy*width+sx)*4, di=(y*width+x)*4, shade=(dx+dy)*38;
        dst[di]=srcData[si]+shade; dst[di+1]=srcData[si+1]+shade; dst[di+2]=srcData[si+2]+shade; 
        }
      }
      context.putImageData(output,0,0);
    }
    function scheduleFrame() { if (!frame && visible && !document.hidden && active) frame=requestAnimationFrame(animate); }
    function animate(time: number) {
      frame=0;
      if (!visible || document.hidden || disposed || !active) { lastFrame=0; return; }
      if (!lastFrame) lastFrame=time-1000/60;
      accumulated+=Math.min(100,time-lastFrame); lastFrame=time;
      let stepped=false, peak=Infinity;
      while (accumulated>=1000/60) { peak=step(); accumulated-=1000/60; stepped=true; }
      if (stepped) { render(); if (peak<0.004) { active=false; lastFrame=accumulated=0; context.putImageData(source!,0,0); } }
      scheduleFrame();
    }
    function scheduleRain() {
      clearTimeout(rainTimer);
      if (!visible || document.hidden || motion.matches || !loaded) return;
      rainTimer=window.setTimeout(() => { impulse(width/sample*(0.12+Math.random()*0.76),height/sample*(0.12+Math.random()*0.76),3.5,21); scheduleRain(); },1000+Math.random()*1000);
    }
    function startVisible() {
      if (!visible || document.hidden || !loaded) return;
      if (initialRipplePending && !motion.matches) { initialRipplePending=false; impulse(width/sample*0.23,height/sample*0.4,5,24); }
      scheduleFrame(); scheduleRain();
    }
    const observer = new IntersectionObserver(entries => { visible=entries[0].isIntersecting; if (visible) startVisible(); else { clearTimeout(rainTimer); cancelAnimationFrame(frame); frame=0; lastFrame=0; } });
    const resizeObserver = new ResizeObserver(resize);
    const onVisibility = () => { if (document.hidden) { clearTimeout(rainTimer); cancelAnimationFrame(frame); frame=0; lastFrame=0; } else startVisible(); };
    const onMotion = () => { if (motion.matches) clearTimeout(rainTimer); else startVisible(); };
    const coordinates = (e: PointerEvent) => { const rect=canvas!.getBoundingClientRect(); return {x:e.clientX-rect.left,y:e.clientY-rect.top}; };
    // Listen above the decorative layer so the clock can remain on top of it.
    const onDown = (e: PointerEvent) => {
      if (e.target instanceof Element && e.target.closest('button, select, input, a, label')) return;
      pointer=coordinates(e); impulse(pointer.x,pointer.y,coarsePointer ? 6.5 : 5,coarsePointer ? 28 : 24);
    };
    const onMove = (e: PointerEvent) => {
      if (!pointer) return;
      const next=coordinates(e), distance=Math.hypot(next.x-pointer.x,next.y-pointer.y), count=Math.floor(distance/9);
      if (!count) return;
      for (let n=1;n<=count;n++) { const t=Math.min(1,n*9/distance); impulse(pointer.x+(next.x-pointer.x)*t,pointer.y+(next.y-pointer.y)*t,coarsePointer ? 1.8 : 1.3,coarsePointer ? 18 : 15); }
      const t=count*9/distance; pointer={x:pointer.x+(next.x-pointer.x)*t,y:pointer.y+(next.y-pointer.y)*t};
    };
    const onUp = () => { pointer=null; };
    photo.onload=()=>{ if(disposed)return; loaded=true; resize(); drawPhoto(); startVisible(); };
    photo.src=src;
    observer.observe(canvas); resizeObserver.observe(canvas);
    document.addEventListener('visibilitychange',onVisibility); motion.addEventListener('change',onMotion);
    window.addEventListener('pointerdown',onDown); window.addEventListener('pointermove',onMove);
    window.addEventListener('pointerup',onUp); window.addEventListener('pointercancel',onUp);
    return () => { disposed=true; photo.onload=null; observer.disconnect(); resizeObserver.disconnect(); clearTimeout(rainTimer); cancelAnimationFrame(frame); document.removeEventListener('visibilitychange',onVisibility); motion.removeEventListener('change',onMotion); window.removeEventListener('pointerdown',onDown); window.removeEventListener('pointermove',onMove); window.removeEventListener('pointerup',onUp); window.removeEventListener('pointercancel',onUp); };
  }, [src]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" style={{ display: 'block', width: '100%', height: '100%', touchAction: 'pan-y' }} />;
}
