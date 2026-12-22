import { existsSync, readFileSync, realpathSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";
import process from "node:process";
import { Option, Schema } from "effect";

const Manifest = Schema.fromJsonString(
	Schema.Struct({
		bin: Schema.optionalKey(Schema.Union([Schema.String, Schema.Record(Schema.String, Schema.String)])),
		name: Schema.optionalKey(Schema.String),
		version: Schema.optionalKey(Schema.String),
	}),
);

function manifestAbove(directory: string): string | undefined {
	const path = join(directory, "package.json");
	if (existsSync(path)) {
		return path;
	}
	const parent = dirname(directory);
	return parent === directory ? undefined : manifestAbove(parent);
}

function startedFile(): string | undefined {
	const path = process.argv[1];
	return path !== undefined && existsSync(path) ? realpathSync(path) : undefined;
}

export interface StartedScript {
	readonly name: string;
	readonly started: boolean;
	readonly version: string | undefined;
}

export function startedScript({ filename: file, main }: ImportMeta): StartedScript {
	const path = manifestAbove(dirname(file));
	const manifest = path === undefined ? undefined : Option.getOrUndefined(Schema.decodeUnknownOption(Manifest)(readFileSync(path, "utf8")));
	const bins = typeof manifest?.bin === "string" ? { [basename(manifest.name ?? "")]: manifest.bin } : (manifest?.bin ?? {});
	const started = startedFile();
	const bin = Object.entries(bins).find(([, target]) => path !== undefined && resolve(dirname(path), target) === started);
	const names = Object.keys(bins);
	const fileName = basename(file, extname(file));
	const packageName = fileName === "cli" && names.length === 1 ? names[0] : undefined;
	return {
		name: bin?.[0] ?? packageName ?? fileName,
		started: main || bin !== undefined,
		version: manifest?.version,
	};
}
