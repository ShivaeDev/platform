import type { Codegen } from "effect";

// The type checker's facts name a namespace import "*" and a default import "default", as Codegen's own constructors do.
const KINDS: Readonly<Record<string, Codegen.Import["kind"]>> = { "*": "Namespace", default: "Default" };

export function importOf(module: string, imported: string, options?: { readonly local?: string; readonly typeOnly?: boolean }): Codegen.Import {
	return {
		attributes: "",
		imported,
		kind: KINDS[imported] ?? "Named",
		local: options?.local ?? imported,
		module,
		typeOnly: options?.typeOnly ?? false,
	};
}
