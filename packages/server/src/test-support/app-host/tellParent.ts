import { writeSync } from "node:fs";
import { Effect, Schema } from "effect";

export const HostNews = Schema.fromJsonString(
	Schema.Union([
		Schema.TaggedStruct("Listening", { url: Schema.String }),
		Schema.TaggedStruct("Closed", { what: Schema.String }),
		Schema.TaggedStruct("Stopped", { millis: Schema.Number }),
	]),
);

const PARENT = 3;

export function tellParent(news: typeof HostNews.Type) {
	return Effect.sync(() => {
		writeSync(PARENT, `${Schema.encodeSync(HostNews)(news)}\n`);
	});
}
