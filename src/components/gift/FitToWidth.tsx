"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

export function FitToWidth({
  designWidth,
  children,
}: {
  designWidth: number;
  children: ReactNode;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [innerHeight, setInnerHeight] = useState<number | null>(null);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    const update = () => {
      const width = outer.clientWidth;
      if (width > 0) setScale(Math.min(1, width / designWidth));
      setInnerHeight(inner.offsetHeight);
    };

    update();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }

    const observer = new ResizeObserver(update);
    observer.observe(outer);
    observer.observe(inner);
    return () => observer.disconnect();
  }, [designWidth]);

  return (
    <div
      ref={outerRef}
      className="mx-auto w-full"
      style={{
        maxWidth: designWidth,
        height: innerHeight === null ? undefined : innerHeight * scale,
      }}
    >
      <div
        ref={innerRef}
        style={{
          width: designWidth,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        {children}
      </div>
    </div>
  );
}
