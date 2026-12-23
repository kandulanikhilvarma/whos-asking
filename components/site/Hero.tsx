"use client";

import { useEffect, useState } from "react";
import { calm } from "./calm";
import css from "./site.module.css";

const ALT = "A green front door, open a few inches on its brass chain. Warm light comes through the gap, and a phone cord runs out under it to a black telephone on the floor.";

/** The picture first. The moving version is fetched once the page has settled, and only by day, on a wide screen, with data to spare. */
export function Hero() {
  const [moving, setMoving] = useState(false);
  useEffect(() => {
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (calm() || saver || !matchMedia("(min-width: 60rem) and (not (prefers-color-scheme: dark))").matches) return;
    const wait = setTimeout(() => setMoving(true), 1800);
    return () => clearTimeout(wait);
  }, []);
  return (
    <div className={css.door}>
      <picture>
        <source media="(prefers-color-scheme: dark)" srcSet="/art/hero-night-600.webp 600w, /art/hero-night.webp 1200w" sizes="(min-width: 60rem) 36rem, 100vw" />
        {/* The picture has a light and a dark version, which next/image cannot switch between. */}
        <img
          src="/art/hero.webp"
          srcSet="/art/hero-600.webp 600w, /art/hero.webp 1200w"
          sizes="(min-width: 60rem) 36rem, 100vw"
          width={1200}
          height={1500}
          alt={ALT}
          fetchPriority="high"
        />
      </picture>
      {moving && (
        <video autoPlay loop muted playsInline disablePictureInPicture aria-hidden="true" onPlaying={(e) => (e.currentTarget.dataset.on = "")}>
          <source src="/art/hero.webm" type="video/webm" />
          <source src="/art/hero.mp4" type="video/mp4" />
        </video>
      )}
    </div>
  );
}
