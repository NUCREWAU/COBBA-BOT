"use client";

import { useRef, useState } from "react";

export function ComingSoonVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(true);

  function toggleMute() {
    const next = !muted;
    setMuted(next);
    if (videoRef.current) videoRef.current.muted = next;
  }

  return (
    <article className="cs-card">
      <div className="cs-video">
        <video
          ref={videoRef}
          src="/cobba-demo.mp4"
          poster="/cobba-demo-poster.jpg?v=3"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
        />
        <button className="cs-mute" type="button" onClick={toggleMute} aria-pressed={!muted}>
          {muted ? "Unmute" : "Mute"}
        </button>
      </div>
    </article>
  );
}
