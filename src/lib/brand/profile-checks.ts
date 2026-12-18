export function profileChecks(input: {
  name: string;
  logoPath: string | null;
  address: string;
  abn: string;
  acn: string;
  phone: string;
  packEmail: string;
}) {
  const checks = {
    logo: Boolean(input.logoPath),
    name: input.name.length > 0,
    address: input.address.length >= 4,
    abn: /^\d{11}$/.test(input.abn.replace(/\D/g, "")),
    acn: /^\d{9}$/.test(input.acn.replace(/\D/g, "")),
    phone: input.phone.replace(/\D/g, "").length >= 8,
    packEmail: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.packEmail),
  };
  return { checks, complete: Object.values(checks).every(Boolean) };
}
