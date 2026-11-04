/** Nomor WhatsApp (tulis di kode, sesuai kesepakatan). Samakan dengan WhatsAppFab.tsx. */
export const WA_NUMBER = "6281226620088";

export const waLink = (text: string) => `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
