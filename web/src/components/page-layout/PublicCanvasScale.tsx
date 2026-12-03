"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./PublicCanvasScale.module.css";

const DEFAULT_CANVAS_WIDTH = 1920;

export function PublicCanvasScale({ children }: { children: ReactNode }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const updateScale = () => {
      const configuredWidth = Number.parseFloat(
        window
          .getComputedStyle(canvas)
          .getPropertyValue("--public-canvas-width"),
      );
      const canvasWidth = configuredWidth || DEFAULT_CANVAS_WIDTH;
      const nextScale = viewport.clientWidth / canvasWidth;
      setScale(Math.max(0.01, nextScale));
    };
    const observer = new ResizeObserver(updateScale);

    observer.observe(viewport);
    updateScale();

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={viewportRef} className={styles.viewport}>
      <div ref={canvasRef} className={styles.canvas} style={{ zoom: scale }}>
        {children}
      </div>
    </div>
  );
}
