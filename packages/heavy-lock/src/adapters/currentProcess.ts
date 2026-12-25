import process from "node:process";
import { Effect } from "effect";

export const currentProcess = Effect.sync(() => ({
	cwd: process.cwd(),
	pid: process.pid,
}));
