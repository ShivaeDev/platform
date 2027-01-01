import { String as Str } from "effect";
import { bytesOf, textOf } from "#fileContent.ts";
import { decodeManifest, manifestJson } from "#template.ts";

export function databaseName(name: string) {
	return name
		.replaceAll(/[.-]/gu, "_")
		.replace(/^[^a-z]/u, "app_$&")
		.slice(0, 58);
}

function displayName(name: string) {
	return Str.capitalize(name.replaceAll(/[._-]+/gu, " ").trim());
}

export function appFile(path: string, content: Uint8Array, name: string) {
	if (path === "package.json") {
		return bytesOf(manifestJson({ ...decodeManifest(textOf(content)), name }));
	}
	if (path === ".env.example") {
		return bytesOf(
			textOf(content)
				.replaceAll("starter_dev", `${databaseName(name)}_dev`)
				.replaceAll("starter_test", `${databaseName(name)}_test`),
		);
	}
	if (["AGENTS.md", "README.md"].includes(path)) {
		return bytesOf(textOf(content).replaceAll("{{appName}}", name));
	}
	if (path === "index.html") {
		return bytesOf(textOf(content).replace("<title>Notes</title>", `<title>${displayName(name)}</title>`));
	}
	if (path === "src/server/mailLook.ts") {
		return bytesOf(textOf(content).replace('name: "Notes"', `name: "${displayName(name)}"`));
	}
	return content;
}
