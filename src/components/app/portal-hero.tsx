export function PortalHero({ logoSrc, name }: { logoSrc: string | null; name: string }) {
  const label = name || "Workspace";
  return (
    <section className="portal-hero">
      <div className="portal-hero-logo">
        {logoSrc ? (
          // The logo is the tenant upload, served from this app.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoSrc} alt={label} />
        ) : (
          <span>{label}</span>
        )}
      </div>
      {name ? <p>{name}</p> : null}
    </section>
  );
}
