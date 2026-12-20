export function NucrewSignature() {
  return (
    <a
      className="nucrew-sign transition hover:border-[#F26B1D]/70 hover:shadow-[0_0_24px_rgba(242,107,29,0.28)]"
      href="https://nucrew.com.au"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Powered by NUCREW — visit nucrew.com.au"
    >
      <span>POWERED BY</span>
      <img src="/nucrew-mark.svg" alt="" width={22} height={17} />
      <span className="nucrew-sign-name">NUCREW</span>
    </a>
  );
}
