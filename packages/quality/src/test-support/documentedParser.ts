import type { SeedFile } from "#testing/adapters/tree.ts";

export function documentedParser(path: string, type: string): SeedFile {
	return { content: `/** External format. */\nexport function parse(text: string): ${type} {\n\treturn JSON.parse(text);\n}\n`, path };
}
