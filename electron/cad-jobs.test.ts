import { describe, expect, it } from "vitest";
import { CadJobs } from "./cad-jobs";

describe("CAD cancellation", () => {
  it("aborts pending work only for the initiating window and allows a restart", async () => {
    const jobs = new CadJobs();
    const pending = jobs.run(42, signal => new Promise((_,reject) => {
      signal.addEventListener("abort", () => reject(signal.reason));
    }));
    expect(jobs.cancel(7)).toBe(false);
    await expect(jobs.run(42, async () => 1)).rejects.toThrow("bereits");
    expect(jobs.cancel(42)).toBe(true);
    await expect(pending).rejects.toThrow("abgebrochen");
    expect(jobs.cancel(42)).toBe(false);
    await expect(jobs.run(42, async () => 2)).resolves.toBe(2);
  });

  it("discards late results and preserves genuine errors", async () => {
    const jobs = new CadJobs();
    const late = jobs.run(1, async () => "old");
    jobs.cancel(1);
    await expect(late).rejects.toThrow("abgebrochen");
    await expect(jobs.run(1, async () => { throw new Error("Fehler"); })).rejects.toThrow("Fehler");
    expect(jobs.cancel(1)).toBe(false);
  });
});
