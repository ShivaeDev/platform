import { enableCompileCache } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { Effect } from "effect";

// The folder is the one that Node itself uses for a compile cache without a name.
export const nodeProgram = {
	cacheCompiledCode: Effect.sync(() => enableCompileCache()),
	compileCache: join(tmpdir(), "node-compile-cache"),
	path: process.execPath,
	pid: process.pid,
} as const;
