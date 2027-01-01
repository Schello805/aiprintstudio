import { describe, expect, it } from "vitest";
import { calculateAiCost, estimateTokens, fetchModelIds, getOpenAiModel, listOpenAiModels } from "./openai-usage";

describe("OpenAI usage estimate", () => {
  it("calculates input, cached input and output with the configured EUR estimate", () => {
    expect(calculateAiCost("gpt-5.6-sol", 1_000_000, 1_000_000, 200_000)).toBeCloseTo(31.372, 6);
  });

  it("never bills more cached tokens than total input tokens", () => {
    expect(calculateAiCost("gpt-5.6-sol", 100, 0, 1_000)).toBeCloseTo(0.000046, 9);
  });

  it("provides a stable preflight token estimate", () => {
    expect(estimateTokens("12345678")).toBe(2);
    expect(estimateTokens("")).toBe(1);
  });

  it("lists account models once and validates selection against the active list", async () => {
    const ids = await fetchModelIds("test", async (url, init) => {
      expect(url).toBe("https://api.openai.com/v1/models");
      expect(init?.body).toBeUndefined();
      return Response.json({data:[{id:"gpt-future"},{id:"tts-1"},{id:"gpt-future"},{id:"ft:gpt-x:org::custom"}, {},null]});
    });
    const models = listOpenAiModels(ids);
    expect(models.map(m => m.id)).toEqual(["ft:gpt-x:org::custom","gpt-future","tts-1"]);
    expect(models.map(m => m.textCandidate)).toEqual([true,true,false]);
    expect(models[1].typicalCostEur).toBeNull();
    expect(getOpenAiModel("gpt-future",ids).id).toBe("gpt-future");
    expect(() => getOpenAiModel("gpt-5.6-sol",ids)).toThrow(/nicht verfügbar/);
  });

  it("handles empty accounts, malformed lists and permission failures", async () => {
    expect(await fetchModelIds("test", async () => Response.json({data:[]}))).toEqual(new Set());
    await expect(fetchModelIds("test", async () => Response.json({}))).rejects.toThrow(/Ungültige/);
    await expect(fetchModelIds("test", async () => new Response(null,{status:403}))).rejects.toThrow(/403/);
  });
});
