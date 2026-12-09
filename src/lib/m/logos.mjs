// Logo bergantian untuk header Beranda: public/logo-tka-01.png ... logo-tka-06.png.
export const LOGO_COUNT = 6;

export function logoSrc(index) {
  const safe = Number.isInteger(index) ? ((index % LOGO_COUNT) + LOGO_COUNT) % LOGO_COUNT : 0;
  return `/logo-tka-${String(safe + 1).padStart(2, "0")}.png`;
}

// Ukuran sesuai rasio gambar sumber (600x447) agar tidak melar.
export const LOGO_SIZE = { width: 72, height: 54 };
