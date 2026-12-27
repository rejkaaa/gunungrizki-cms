import { createContext } from "react";

// Jumlah baris section yang sedang dipakai blok terpilih. Dipakai untuk meratakan blok secara vertikal.
export const PlacementBoundsContext = createContext<{ rows: number | null }>({ rows: null });
