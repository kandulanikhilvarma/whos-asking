"use client";

import { useImperativeHandle, useRef, type Ref } from "react";
import { calm } from "./calm";

export interface ClipHandle {
  play(): void;
}

/** A silent Blender clip. It shows its first frame until something asks it to move. */
export function Clip({ shot, alt, className, ref }: { shot: string; alt: string; className?: string; ref?: Ref<ClipHandle> }) {
  const video = useRef<HTMLVideoElement>(null);
  const play = () => {
    const v = video.current;
    if (!v || calm() || !v.paused) return;
    v.currentTime = 0;
    v.play().catch(() => {});
  };
  useImperativeHandle(ref, () => ({ play }));
  return (
    <video
      ref={video}
      className={className}
      width={720}
      height={720}
      poster={`/art/${shot}.webp`}
      preload="none"
      muted
      playsInline
      disablePictureInPicture
      role="img"
      aria-label={alt}
      onPointerEnter={play}
    >
      <source src={`/art/${shot}.webm`} type="video/webm" />
      <source src={`/art/${shot}.mp4`} type="video/mp4" />
    </video>
  );
}
