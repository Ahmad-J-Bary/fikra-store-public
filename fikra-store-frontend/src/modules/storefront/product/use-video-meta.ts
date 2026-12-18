import { useEffect, useState } from "react";

export function formatDuration(seconds: number) {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

/** Reads the video length and grabs one frame to use as its poster. */
export function useVideoMeta(src: string | undefined) {
  const [meta, setMeta] = useState<{ duration: number; poster: string } | null>(null);

  useEffect(() => {
    setMeta(null);
    if (!src) return;
    let cancelled = false;
    const video = document.createElement("video");
    video.preload = "metadata";
    video.muted = true;
    video.playsInline = true;

    const stop = () => {
      video.removeAttribute("src");
      video.load();
    };

    const onMeta = () => {
      if (cancelled) return;
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      setMeta({ duration, poster: "" });
      try {
        video.currentTime = Math.min(0.1, duration > 0 ? duration / 2 : 0);
      } catch {
        stop();
      }
    };

    const onSeek = () => {
      if (cancelled) return;
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      try {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 320;
        canvas.height = video.videoHeight || 320;
        canvas.getContext("2d")?.drawImage(video, 0, 0, canvas.width, canvas.height);
        setMeta({ duration, poster: canvas.toDataURL("image/jpeg", 0.8) });
      } catch {
        // Keep the duration only when the frame cannot be drawn.
      }
      stop();
    };

    video.addEventListener("loadedmetadata", onMeta);
    video.addEventListener("seeked", onSeek);
    video.src = src;
    return () => {
      cancelled = true;
      video.removeEventListener("loadedmetadata", onMeta);
      video.removeEventListener("seeked", onSeek);
      stop();
    };
  }, [src]);

  return meta;
}
