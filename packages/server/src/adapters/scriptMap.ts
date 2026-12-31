import { SourceMap } from "node:module";
import { Effect } from "effect";

export function scriptMap(text: string) {
	return Effect.try((): SourceMap => new SourceMap(JSON.parse(text)));
}
