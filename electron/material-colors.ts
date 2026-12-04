function parseHexColor(color: string): readonly [number, number, number] {
  return [
    Number.parseInt(color.slice(1, 3), 16),
    Number.parseInt(color.slice(3, 5), 16),
    Number.parseInt(color.slice(5, 7), 16)
  ];
}

export function buildColorCellAssignments(
  rgba: Buffer,
  cellMask: boolean[],
  width: number,
  height: number,
  colors: string[],
  subjectPixels?: boolean[],
  surfaceHeights?: { pixels: number[]; cells: number[] }
): number[] {
  const palette = colors.map((color) => {
    const [r, g, b] = parseHexColor(color);
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    return [r, g, b, chroma] as const;
  });
  const nearestPaletteIndex = (red: number, green: number, blue: number) => {
    const chroma = Math.max(red, green, blue) - Math.min(red, green, blue);
    let best = 0;
    let bestDistance = Number.POSITIVE_INFINITY;
    palette.forEach(([r, g, b, pc], index) => {
      const distance = (red - r) ** 2 + (green - g) ** 2 + (blue - b) ** 2 + (chroma - pc) ** 2 * 1.5;
      if (distance < bestDistance) {
        best = index;
        bestDistance = distance;
      }
    });
    return { index: best, distance: bestDistance };
  };
  return Array.from({ length: (width - 1) * (height - 1) }, (_, cell) => {
    if (!cellMask[cell]) return -1;
    const x = cell % (width - 1), y = Math.floor(cell / (width - 1));
    const pixel = y * width + x;
    const corners = [pixel, pixel + 1, pixel + width, pixel + width + 1];
    const motifSamples = subjectPixels ? corners.filter((sample) => subjectPixels[sample]) : corners;
    // Bei freigestellten Wortmarken dürfen weiße Hintergrundpixel nicht in
    // die Buchstabenfarbe einfließen. Gerade bei dünnen Schriften bestand
    // eine Zelle sonst überwiegend aus Hintergrund und wurde als Weiß exportiert.
    const samples = motifSamples.length ? motifSamples : corners;
    const votes = new Float64Array(palette.length);
    for (const sample of samples) {
      const alpha = rgba[sample * 4 + 3] / 255;
      if (alpha <= 0) continue;
      if (surfaceHeights) {
        const top = Math.round(surfaceHeights.pixels[sample] / 0.2) * 0.2;
        if (Math.abs(top - surfaceHeights.cells[cell]) > 0.05) continue;
      }
      const match = nearestPaletteIndex(rgba[sample * 4], rgba[sample * 4 + 1], rgba[sample * 4 + 2]);
      // Mixed antialias pixels are poor color evidence. For a layered
      // emblem, leave these cells unassigned so the canonical face can use
      // a nearby solid color from the same height band instead.
      if (surfaceHeights && match.distance > 3 * 64 ** 2) continue;
      votes[match.index] += alpha;
    }
    let best = 0;
    let bestVote = -1;
    for (let index = 0; index < votes.length; index += 1) {
      if (votes[index] > bestVote) {
        bestVote = votes[index];
        best = index;
      }
    }
    return surfaceHeights && bestVote <= 0 ? -1 : best;
  });
}

