import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { promisify } from "node:util";
import { brotliCompress } from "node:zlib";
import type { Plugin } from "vite";

const compress = promisify(brotliCompress);

// A proxy in front of the app packs its files with gzip at best. The installed app has its files on the phone, so these would only take room there.
export function brotliPlugin(): Plugin {
	return {
		apply: "build",
		applyToEnvironment: ({ config }) => config.consumer === "client" && config.mode !== "native",
		name: "shivaedev:build-brotli",
		async writeBundle({ dir = "" }, bundle) {
			const files = Object.keys(bundle).filter((name) => /\.(?:css|js)$/u.test(name));
			await Promise.all(files.map(async (name) => writeFile(join(dir, `${name}.br`), await compress(await readFile(join(dir, name))))));
		},
	};
}
