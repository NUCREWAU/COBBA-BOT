const WEIGHTS = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];

export const ACCENT_SWATCHES = ["#F26B1D", "#FFB547", "#7CC4FF", "#3DDC97", "#FF7AB6", "#FFFFFF"] as const;

export function validAbn(value: string) {
  const digits = value.replace(/\D/g, "");
  if (!/^\d{11}$/.test(digits)) return false;
  const numbers = digits.split("").map(Number);
  numbers[0] -= 1;
  const sum = numbers.reduce((total, digit, index) => total + digit * WEIGHTS[index], 0);
  return sum % 89 === 0;
}

export function accentOrDefault(value: string | null | undefined) {
  const clean = (value ?? "").trim().toUpperCase();
  return (ACCENT_SWATCHES as readonly string[]).includes(clean) ? clean : "#F26B1D";
}
