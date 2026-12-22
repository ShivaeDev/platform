import { Buffer } from "node:buffer";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Effect, Schema } from "effect";
import { decodeTemplate } from "#template.ts";
import type { Engine } from "#test/generate.ts";

const decodeFields = Schema.decodeUnknownSync(Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown)));

export function templateReadouts(engine: Engine) {
	return {
		packedFiles: () =>
			Effect.sync(() =>
				Object.fromEntries(
					decodeTemplate(readFileSync(engine.source.output, "utf8")).map(({ content, path }) => [path, Buffer.from(content, "base64").toString()]),
				),
			),
		starterManifestFields: () => Effect.sync(() => Object.keys(decodeFields(readFileSync(join(engine.source.starter, "package.json"), "utf8")))),
	};
}
