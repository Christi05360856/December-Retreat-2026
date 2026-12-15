"use client";

import { useEffect, useRef } from "react";

const TRACKS = [
  "/audio/Boney_M_Christmas_Album_-_Feliz_Navidad_(mp3.pm).mp3",
  "/audio/The_Christmas_Album_-_Boney_M_-_Mary_s_Born_Child_(mp3.pm).mp3",
  "/audio/Singing_Bell_-_Jingle_Bells_Jingle_Bells_Jingle_all_the_way_(mp3.pm).mp3",
];

function pickRandomTrack(excludeSrc?: string): string {
  if (TRACKS.length <= 1) return TRACKS[0];
  const pool = excludeSrc ? TRACKS.filter((t) => t !== excludeSrc) : TRACKS;
  return pool[Math.floor(Math.random() * pool.length)];
}

export default function BackgroundMusic() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const currentSrcRef = useRef<string>("");

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const startTrack = (src: string) => {
      currentSrcRef.current = src;
      audio.src = encodeURI(src);
      audio.load();
      return audio.play().catch(() => {});
    };

    void startTrack(pickRandomTrack());

    const handleInteraction = () => {
      if (!audio.src) {
        void startTrack(pickRandomTrack());
        return;
      }
      if (audio.paused) {
        void audio.play().catch(() => {});
      }
    };

    window.addEventListener("pointerdown", handleInteraction, { passive: true });
    window.addEventListener("touchstart", handleInteraction, { passive: true });
    window.addEventListener("click", handleInteraction, { passive: true });
    window.addEventListener("keydown", handleInteraction, { passive: true });

    return () => {
      window.removeEventListener("pointerdown", handleInteraction);
      window.removeEventListener("touchstart", handleInteraction);
      window.removeEventListener("click", handleInteraction);
      window.removeEventListener("keydown", handleInteraction);
    };
  }, []);

  const handleEnded = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const next = pickRandomTrack(currentSrcRef.current);
    currentSrcRef.current = next;
    audio.src = encodeURI(next);
    audio.load();
    void audio.play().catch(() => {});
  };

  return (
    <audio
      ref={audioRef}
      preload="auto"
      playsInline
      onEnded={handleEnded}
      style={{ display: "none" }}
    />
  );
}
