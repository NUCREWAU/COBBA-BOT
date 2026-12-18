"use client";

import { useEffect, useState } from "react";
import { BotFace } from "@/components/brand/bot-face";

export function DemoVideo() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    fetch("/cobba-demo.mp4", { method: "HEAD" })
      .then((response) => {
        if (live) setReady(response.ok);
      })
      .catch(() => {
        if (live) setReady(false);
      });
    return () => {
      live = false;
    };
  }, []);
  return (
    <section className="lean-video" id="video">
      <p className="lean-kicker">Watch it run</p>
      <h2>See the whole mobe <span>on autopilot.</span></h2>
      <div className="lean-video-frame">
        {ready ? (
          <video controls playsInline preload="metadata" src="/cobba-demo.mp4">
            Your browser cannot play this video.
          </video>
        ) : (
          <div className="lean-video-poster">
            <BotFace size={92} />
            <span className="lean-video-play" aria-hidden="true">▶</span>
            <p>Demo video ready for upload</p>
          </div>
        )}
      </div>
    </section>
  );
}
