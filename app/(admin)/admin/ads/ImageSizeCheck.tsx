"use client";
import { useEffect, useState } from "react";

/**
 * Shows the uploaded image's real size and warns when its shape doesn't
 * match the ad space (it would then show with empty space around it).
 */
export default function ImageSizeCheck({ src, width, height }: { src: string; width: number; height: number }) {
  const [size, setSize] = useState<{ src: string; w: number; h: number } | null>(null);

  useEffect(() => {
    if (!src) return;
    let alive = true;
    const img = new Image();
    img.onload = () => alive && setSize({ src, w: img.naturalWidth, h: img.naturalHeight });
    img.src = src;
    return () => {
      alive = false;
    };
  }, [src]);

  if (!src || !size || size.src !== src) return null;
  const want = width / height;
  const got = size.w / size.h;
  const shapeOk = Math.abs(got - want) / want <= 0.08;
  const tooSmall = size.w < width * 0.75;

  if (shapeOk && !tooSmall) {
    return <p className="mt-1.5 text-[11px] text-green font-body">✓ {size.w} × {size.h} px — right size</p>;
  }
  return (
    <p className="mt-1.5 text-[11px] leading-snug text-amber-700 font-body">
      This image is {size.w} × {size.h} px.{" "}
      {!shapeOk
        ? `It should be ${width} × ${height}, so it will show smaller, with empty space around it.`
        : `It may look blurry; ${width} × ${height} px is best.`}
    </p>
  );
}
