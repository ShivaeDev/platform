import { enableCompileCache } from "node:module";
import { parentPort, workerData } from "node:worker_threads";
import { Effect } from "effect";

// The cache the entry point turned on does not reach a thread.
enableCompileCache();
const [{ walkShare }, { services }] = await Promise.all([import("#rules/walkInThreads.ts"), import("#services.ts")]);
parentPort?.postMessage(await Effect.runPromise(Effect.provide(walkShare(workerData), services)));
