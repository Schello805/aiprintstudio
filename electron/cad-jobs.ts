import { Worker } from "node:worker_threads";
import type { buildCadModel, CadPlan } from "./cad.js";

export class CadJobs {
  private active = new Map<number, AbortController>();

  cancel(owner: number) {
    const controller = this.active.get(owner);
    if (!controller) return false;
    controller.abort();
    return true;
  }

  async run<T>(owner: number, task: (signal: AbortSignal) => Promise<T>) {
    if (this.active.has(owner)) throw new Error("Ein Modell wird bereits erstellt.");
    const controller = new AbortController();
    this.active.set(owner, controller);
    try {
      const result = await task(controller.signal);
      controller.signal.throwIfAborted();
      return result;
    } catch (error) {
      if (controller.signal.aborted) throw new Error("Erstellung abgebrochen.");
      throw error;
    } finally {
      this.active.delete(owner);
    }
  }
}

type Model = Awaited<ReturnType<typeof buildCadModel>>;
export async function renderInWorker(plan: CadPlan, signal: AbortSignal) {
  signal.throwIfAborted();
  const worker = new Worker(new URL("./cad-worker.js", import.meta.url), {workerData: plan});
  const stop = () => { void worker.terminate(); };
  signal.addEventListener("abort", stop, {once:true});
  try {
    const result = await new Promise<{stl: Uint8Array; geometry: Omit<Model,"stl">}>((resolve,reject) => {
      worker.once("message", resolve);
      worker.once("error", reject);
      worker.once("exit", () => reject(signal.reason ?? new Error("CAD-Berechnung unerwartet beendet.")));
    });
    signal.throwIfAborted();
    return result;
  } finally {
    signal.removeEventListener("abort", stop);
    await worker.terminate();
  }
}
