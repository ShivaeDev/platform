import { Effect, FileSystem, Option, Path } from "effect";
import { scriptMap } from "#adapters/scriptMap.ts";

const FRAME = /https?:\/\/[^\s/()@]+\/assets\/(?<script>\w[\w.-]*\.js)(?:\?[^\s:]*)?:(?<line>\d+):(?<column>\d+)/gu;

const mapOf = Effect.fnUntraced(function* (root: string, script: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const text = yield* fs.readFileString(path.join(root, "assets", `${script}.map`));
	return yield* scriptMap(text);
}, Effect.option);

// A browser names a line of the built script, which the next release deletes. The build leaves a map beside each script that leads to the source file.
export const sourceLines = Effect.fn("Server.sourceLines")(function* (root: string, stack: string) {
	const scripts = [...new Set([...stack.matchAll(FRAME)].map(({ groups }) => groups?.script ?? ""))];
	const maps = new Map(yield* Effect.forEach(scripts, (script) => Effect.map(mapOf(root, script), (map) => [script, map] as const)));
	return stack.replaceAll(FRAME, (frame: string, script: string, line: string, column: string) => {
		const origin = Option.map(maps.get(script) ?? Option.none(), (map) => map.findEntry(Number(line) - 1, Number(column) - 1));
		if (Option.isNone(origin) || !("originalSource" in origin.value)) {
			return frame;
		}
		const { originalColumn, originalLine, originalSource } = origin.value;
		return `${originalSource.replace(/^(?:\.\.\/)+/u, "")}:${originalLine + 1}:${originalColumn + 1}`;
	});
});
