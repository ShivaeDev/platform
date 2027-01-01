import { Codegen } from "effect";
import type { Copied } from "#emit.ts";

export function importsIn(parts: Copied | undefined): readonly Codegen.Import[] {
	return (parts ?? []).filter((part) => typeof part !== "string");
}

export function copiedCode(file: Codegen.Module, parts: Copied) {
	return Codegen.join(
		parts.map((part) => (typeof part === "string" ? part : file.addImport(part))),
		"",
	);
}
