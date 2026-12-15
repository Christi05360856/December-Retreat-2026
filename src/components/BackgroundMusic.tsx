"use client";

import { useEffect, useRef, useState, useCallback } from "react";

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
  const hasStartedRef = useRef<boolean>(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTitle, setCurrentTitle] = useState("");

  // Initialize shuffled queue once on mount
  const ensureQueue = useCallback(() => {
    if (queueRef.current.length === 0) {
      queueRef.current = shuffleArray(PLAYLIST);
      currentIndexRef.current = 0;
    }
  }, []);

  const loadTrack = useCallback((index: number, autoPlay: boolean) => {
    const audio = audioRef.current;
    if (!audio || queueRef.current.length === 0) return;

    const track = queueRef.current[index];
    setCurrentTitle(track.title);
    audio.src = track.src;
    audio.load();

    if (autoPlay) {
      audio
        .play()
        .then(() => {
          hasStartedRef.current = true;
          setIsPlaying(true);
        })
        .catch(() => {
          // Browser blocked autoplay until first user interaction
          setIsPlaying(false);
        });
    }
  }, []);

  const playNextTrack = useCallback(() => {
    const lastTrack = queueRef.current[currentIndexRef.current];
    let nextIndex = currentIndexRef.current + 1;

    // Reshuffle when a full cycle finishes, avoiding immediate repeat of the last song
    if (nextIndex >= queueRef.current.length) {
      const newQueue = shuffleArray(PLAYLIST);
      if (newQueue.length > 1 && lastTrack && newQueue[0].src === lastTrack.src) {
        [newQueue[0], newQueue[1]] = [newQueue[1], newQueue[0]];
      }
      queueRef.current = newQueue;
      nextIndex = 0;
    }

    currentIndexRef.current = nextIndex;
    loadTrack(nextIndex, true);
  }, [loadTrack]);

  useEffect(() => {
    ensureQueue();
    loadTrack(0, true);

    // Fallback: start immediately on the user's very first tap/click/keypress if autoplay was blocked
    const unlockAudio = () => {
      const audio = audioRef.current;
      if (!audio || hasStartedRef.current) return;

      audio
        .play()
        .then(() => {
          hasStartedRef.current = true;
          setIsPlaying(true);
          cleanupListeners();
        })
        .catch(() => {
          // Still blocked; keep listeners active
        });
    };

    const cleanupListeners = () => {
      window.removeEventListener("pointerdown", unlockAudio);
      window.removeEventListener("keydown", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
    };

    window.addEventListener("pointerdown", unlockAudio, { passive: true });
    window.addEventListener("keydown", unlockAudio, { passive: true });
    window.addEventListener("touchstart", unlockAudio, { passive: true });

    return () => {
      cleanupListeners();
    };
  }, [ensureQueue, loadTrack]);

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (audio.paused) {
      audio
        .play()
        .then(() => {
          hasStartedRef.current = true;
          setIsPlaying(true);
        })
        .catch(() => {});
    } else {
      audio.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.muted = !audio.muted;
    setIsMuted(audio.muted);
  };

  return (
    <>
      <audio
        ref={audioRef}
        preload="auto"
        onEnded={playNextTrack}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      {/* Compact floating audio controller matching site theme */}
      <div
        style={{
          position: "fixed",
          bottom: "16px",
          left: "16px",
          zIndex: 9999,
          display: "flex",
          alignItems: "center",
          gap: "8px",
          backgroundColor: "#6B0E1B",
          color: "#fffcf5",
          padding: "8px 12px",
          borderRadius: "9999px",
          fontSize: "12px",
          boxShadow: "0 6px 16px rgba(31, 20, 23, 0.25)",
          border: "1px solid rgba(233, 169, 18, 0.55)",
        }}
      >
        <button
          type="button"
          onClick={togglePlayPause}
          aria-label={isPlaying ? "Pause Christmas music" : "Play Christmas music"}
          style={{
            background: "#e9a912",
            color: "#1f1417",
            border: "none",
            borderRadius: "9999px",
            width: "22px",
            height: "22px",
            cursor: "pointer",
            fontWeight: 700,
            fontSize: "10px",
            padding: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {isPlaying ? "❚❚" : "▶"}
        </button>

        <span
          style={{
            maxWidth: "125px",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            fontWeight: 500,
          }}
          title={currentTitle}
        >
          {isPlaying ? `♪ ${currentTitle}` : "Tap for Music"}
        </span>

        <button
          type="button"
          onClick={playNextTrack}
          aria-label="Next song"
          title="Next song"
          style={{
            background: "none",
            border: "none",
            color: "#fffcf5",
            cursor: "pointer",
            padding: "0 2px",
            opacity: 0.9,
          }}
        >
          ⏭
        </button>

        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? "Unmute" : "Mute"}
          title={isMuted ? "Unmute" : "Mute"}
          style={{
            background: "none",
            border: "none",
            color: "#fffcf5",
            cursor: "pointer",
            padding: 0,
            opacity: 0.9,
          }}
        >
          {isMuted ? "🔇" : "🔊"}
        </button>
      </div>
    </>
  );
}
