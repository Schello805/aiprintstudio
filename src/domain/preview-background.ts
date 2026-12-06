export function defaultPreviewBackground(materialView: string, parts: Array<{ color: string; indices: number[] }>): "dark" | "light" {
  if (materialView === "black") return "light";
  if (materialView !== "original") return "dark";
  let total = 0, dark = 0;
  for (const part of parts) {
    const hex = /^#([0-9a-f]{6})$/i.exec(part.color)?.[1];
    if (!hex) continue;
    const luminance = 0.2126 * parseInt(hex.slice(0, 2), 16) + 0.7152 * parseInt(hex.slice(2, 4), 16) + 0.0722 * parseInt(hex.slice(4, 6), 16);
    total += part.indices.length;
    if (luminance < 64) dark += part.indices.length;
  }
  return total > 0 && dark / total >= 0.5 ? "light" : "dark";
}
