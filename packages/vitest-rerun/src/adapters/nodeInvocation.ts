import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { Effect } from "effect";

export const nodeInvocation = Effect.sync(() => ({
	// The folder that Node itself uses when a program asks for a compile cache without naming one.
	compileCache: join(tmpdir(), "node-compile-cache"),
	execArgv: process.execArgv,
	execPath: process.execPath,
}));
