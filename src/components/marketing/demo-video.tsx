export function DemoVideo() {
  return (
    <section className="lean-video" id="video">
      <div className="lean-video-copy">
        <p className="lean-kicker">Watch it run</p>
        <h2>See the whole mobe <span>on autopilot.</span></h2>
        <p className="lean-video-caption">From the first chase to the Mobe Pack, in 36 seconds. It never sleeps. Your data is stored in Sydney, Australia.</p>
      </div>
      <div className="lean-video-stage">
        <div className="lean-video-frame">
          <video
            src="/cobba-demo.mp4?v=2"
            poster="/cobba-demo-poster.jpg?v=2"
            controls
            playsInline
            preload="metadata"
            className="w-full h-full object-cover"
          >
            Your browser cannot play this video.
          </video>
        </div>
      </div>
    </section>
  );
}
