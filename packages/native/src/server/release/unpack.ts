import { Effect } from "effect";
import { buildTool } from "#server/release/buildTool.ts";

export const unpack = Effect.fn("Native.unpack")(function* (file: string, folder: string, members: readonly string[] = []) {
	yield* buildTool("Opening the signed file", "unzip", ["-q", "-o", file, ...members, "-d", folder]);
});
