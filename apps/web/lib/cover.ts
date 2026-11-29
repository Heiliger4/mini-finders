const COVERS = [
  "1523050854058-8df90110c9f1",
  "1541339907198-e08756dedf3f",
  "1523580494863-6f3031224c94",
  "1607237138185-eedd9c632b0b",
  "1571260899304-425eee4c7efc",
  "1509062522246-3755977927d7",
  "1580582932707-520aed937458",
  "1568667256549-094345857637",
  "1497633762265-9d179a990aa6",
  "1481627834876-b7833e8f5570",
  "1524995997946-a1c2e315a42f",
  "1516979187457-637abb4f9353",
  "1456513080510-7bf3a84b82f8",
  "1434030216411-0b793f4b4173",
  "1455390582262-044cdead277a",
  "1456327102063-fb5054efe647",
  "1472289065668-ce650ac443d2",
  "1488190211105-8b0e65b80b4e",
  "1454165804606-c3d57bc86b40",
  "1517245386807-bb43f82c33c4",
  "1522202176988-66273c2fd55f",
  "1521737711867-e3b97375f902",
  "1517048676732-d65bc937f952",
  "1427504494785-3a9ca7044f45",
  "1524178232363-1fb2b075b655",
  "1503676260728-1c00da094a0b",
  "1523240795612-9a054b0db644",
  "1562774053-701939374585",
  "1627556704290-2b1f5853ff78",
  "1540959733332-eab4deabeeaf",
  "1502602898657-3e91760cbb34",
  "1513635269975-59663e0ac1ad",
  "1469474968028-56623f02e42e",
  "1488646953014-85cb44e25828",
  "1436491865332-7a61a109cc05",
  "1529070538774-1843cb3265df",
  "1577896851231-70ef18881754",
  "1557804506-669a67965ba0",
  "1498243691581-b145c3f54a5a",
  "1519681393784-d120267933ba",
] as const;

function hash(value: string) {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) h = (h * 31 + value.charCodeAt(i)) >>> 0;
  return h;
}

export function optimizeCoverUrl(url: string, width = 800) {
  if (!url.includes("images.unsplash.com")) return url;
  try {
    const parsed = new URL(url);
    parsed.searchParams.set("auto", "format");
    parsed.searchParams.set("fit", "crop");
    parsed.searchParams.set("w", String(width));
    parsed.searchParams.set("q", "70");
    return parsed.toString();
  } catch {
    return url;
  }
}

export function stockCover(id: string) {
  const photo = COVERS[hash(id) % COVERS.length];
  return `https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&w=800&q=70`;
}

export function isBrokenCover(url?: string | null) {
  if (!url) return true;
  if (!url.includes("unsplash.com/photo-")) return false;
  return !COVERS.some((id) => url.includes(id));
}

export function scholarshipCover(id: string, imageUrl?: string | null) {
  if (imageUrl && !isBrokenCover(imageUrl)) return optimizeCoverUrl(imageUrl);
  return stockCover(id);
}

const DESTINATION_COVERS: Record<string, string> = {
  "United Kingdom": "1513635269975-59663e0ac1ad",
  Germany: "1524178232363-1fb2b075b655",
  "United States": "1523240795612-9a054b0db644",
  Canada: "1522202176988-66273c2fd55f",
  Australia: "1627556704290-2b1f5853ff78",
  Japan: "1540959733332-eab4deabeeaf",
  France: "1502602898657-3e91760cbb34",
  Netherlands: "1454165804606-c3d57bc86b40",
};

export function destinationCover(country: string, imageUrl?: string | null) {
  const mapped = DESTINATION_COVERS[country];
  if (mapped) return `https://images.unsplash.com/photo-${mapped}?auto=format&fit=crop&w=800&q=70`;
  if (imageUrl && !isBrokenCover(imageUrl)) return imageUrl;
  return stockCover(country);
}
