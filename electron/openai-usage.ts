export const openAiModels = [
  {
    id: "gpt-5.6-sol",
    name: "GPT-5.6 Sol",
    role: "Beste Qualität",
    description: "Für komplexe Formen und die zuverlässigsten CAD-Pläne.",
    inputUsdPerMillion: 5,
    cachedInputUsdPerMillion: 0.5,
    outputUsdPerMillion: 30
  },
  {
    id: "gpt-5.6-terra",
    name: "GPT-5.6 Terra",
    role: "Empfohlen",
    description: "Sehr gute Balance aus Modellqualität und Kosten.",
    inputUsdPerMillion: 2.5,
    cachedInputUsdPerMillion: 0.25,
    outputUsdPerMillion: 15
  },
  {
    id: "gpt-5.6-luna",
    name: "GPT-5.6 Luna",
    role: "Günstig",
    description: "Für einfache Modelle und kostensensible Versuche.",
    inputUsdPerMillion: 1,
    cachedInputUsdPerMillion: 0.1,
    outputUsdPerMillion: 6
  }
] as const;

export type OpenAiModelId = string;
export const defaultOpenAiModel: OpenAiModelId = "gpt-5.6-terra";
export const usdToEurEstimate = 0.92;

export function getOpenAiModel(modelId: string, available: ReadonlySet<string>) {
  if (!available.has(modelId)) throw new Error("Dieses Modell ist im aktuellen API-Zugang nicht verfügbar. Aktualisiere die Modellliste.");
  return { id: modelId };
}

export async function fetchModelIds(apiKey: string, request = fetch): Promise<Set<string>> {
  const response = await request("https://api.openai.com/v1/models", {
    headers: { Authorization: `Bearer ${apiKey}` },
    redirect: "error", signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw new Error(`OpenAI-Modellliste nicht verfügbar (HTTP ${response.status}). Prüfe den API-Zugang und die Leseberechtigung für Modelle.`);
  const body = await response.json() as {data?: Array<{id?: unknown}>};
  if (!Array.isArray(body?.data)) throw new Error("Ungültige Modellliste von OpenAI.");
  return new Set(body.data.map(item => item?.id).filter((id): id is string =>
    typeof id === "string" && id.length > 0 && id.length <= 512 && !/\s/.test(id)));
}

export function calculateAiCost(modelId: OpenAiModelId, inputTokens: number, outputTokens: number, cachedTokens = 0): number | null {
  const pricing = openAiModels.find(model => model.id === modelId);
  if (!pricing) return null;
  const safeInput = Math.max(0, inputTokens);
  const safeCached = Math.min(safeInput, Math.max(0, cachedTokens));
  const regularInput = safeInput - safeCached;
  const usd = (
    regularInput * pricing.inputUsdPerMillion +
    safeCached * pricing.cachedInputUsdPerMillion +
    Math.max(0, outputTokens) * pricing.outputUsdPerMillion
  ) / 1_000_000;
  return usd * usdToEurEstimate;
}

export function listOpenAiModels(ids: ReadonlySet<string>) {
  return Array.from(ids, id => {
    const pricing = openAiModels.find(model => model.id === id);
    const textCandidate = /^(?:ft:)?(?:gpt-|o[1-9]|chatgpt-|codex)/i.test(id)
      && !/(audio|image|realtime|transcribe|tts|embedding|moderation|search-preview)/i.test(id);
    return {
      id, name: pricing?.name ?? id, textCandidate,
      inputUsdPerMillion: pricing?.inputUsdPerMillion ?? null,
      outputUsdPerMillion: pricing?.outputUsdPerMillion ?? null,
      typicalCostEur: calculateAiCost(id, 1000, 2000)
    };
  }).sort((a,b) => a.id.localeCompare(b.id,"en",{numeric:true}));
}

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}
