import { parentPort, workerData } from "node:worker_threads";
import { buildCadModel } from "./cad.js";

const { stl, ...geometry } = await buildCadModel(workerData);
parentPort?.postMessage({ stl, geometry });
