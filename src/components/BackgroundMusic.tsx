"use client";

import { useEffect, useRef, useCallback } from "react";

interface Track {
  title: string;
  src: string;
}

const PLAYLIST: Track[] = [
  { title: "Feliz Navidad", src: "/audio/feliz-navidad.mp3" },
  { title: "Mary's Boy Child", src: "/audio/marys-boy-child.mp3" },
  { title: "Jingle Bells", src: "/audio/jingle-bells.mp3" },
];

function shuffleArray<T>(array: T[]): T[] {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export default function BackgroundMusic() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const queueRef = useRef<Track[]>([]);
  const currentIndexRef = useRef<number>(0);
  const isUnlockedRef = useRef<boolean>(false);

  const ensureQueue = useCallback(() => {
    if (queueRef.current.length === 0) {
      queueRef.current = shuffleArray(PLAYLIST);
      currentIndexRef.current = 0;
    }
  }, []);

  const attemptPlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return Promise.resolve(false);

    return audio
      .play()
      .then(() => {
        isUnlockedRef.current = true;
        return true;
      })
      .catch((err) => {
        if (err?.name !== "NotAllowedError") {
          console.warn("[BackgroundMusic] Playback error:", err);
        }
        return false;
      });
  }, []);

  const loadTrack = useCallback(
    (index: number, shouldPlay: boolean) => {
      const audio = audioRef.current;
      if (!audio || queueRef.current.length === 0) return;

      const track = queueRef.current[index];
      audio.src = track.src;
      audio.load();

      if (shouldPlay) {
        void attemptPlay();
      }
    },
    [attemptPlay]
  );

  const playNextTrack = useCallback(() => {
    const lastTrack = queueRef.current[currentIndexRef.current];
    let nextIndex = currentIndexRef.current + 1;

    if (nextIndex >= queueRef.current.length) {
      const reshuffled = shuffleArray(PLAYLIST);
      if (
        reshuffled.length > 1 &&
        lastTrack &&
        reshuffled[0].src === lastTrack.src
      ) {
        [reshuffled[0], reshuffled[1]] = [reshuffled[1], reshuffled[0]];
      }
      queueRef.current = reshuffled;
      nextIndex = 0;
    }

    currentIndexRef.current = nextIndex;
    loadTrack(nextIndex, true);
  }, [loadTrack]);

  useEffect(() => {
    ensureQueue();
    loadTrack(0, true);

    const handleUserGesture = () => {
      if (isUnlockedRef.current) {
        const audio = audioRef.current;
        if (audio && audio.paused) {
          void attemptPlay();
        }
        return;
      }

      void attemptPlay().then((started) => {
        if (started) {
          cleanup();
        }
      });
    };

    const cleanup = () => {
      window.removeEventListener("pointerdown", handleUserGesture);
      window.removeEventListener("touchstart", handleUserGesture);
      window.removeEventListener("click", handleUserGesture);
      window.removeEventListener("keydown", handleUserGesture);
    };

    window.addEventListener("pointerdown", handleUserGesture, { passive: true });
    window.addEventListener("touchstart", handleUserGesture, { passive: true });
    window.addEventListener("click", handleUserGesture, { passive: true });
    window.addEventListener("keydown", handleUserGesture, { passive: true });

    return () => {
      cleanup();
    };
  }, [attemptPlay, ensureQueue, loadTrack]);

  return (
    <audio
      ref={audioRef}
      preload="auto"
      playsInline
      onEnded={playNextTrack}
      onError={() => {
        const currentSrc = audioRef.current?.currentSrc || "";
        console.warn("[BackgroundMusic] Failed to load audio file:", currentSrc);
      }}
    />
  );
}
