export function TenantHome({ name, logo }: { name: string; logo: boolean }) {
  return (
    <main className="track">
      <section className="portal-hero">
        <div className="portal-hero-logo">
          {logo ? (
            // The logo is the tenant upload for this onboarding host.
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/api/brand/host-logo" alt={name} />
          ) : (
            <span>{name}</span>
          )}
        </div>
        {name ? <p>{name}</p> : null}
      </section>
      <h1>Open the link from your message.</h1>
      <p>Your onboarding form and reference checks open from the link sent to you.</p>
    </main>
  );
}
