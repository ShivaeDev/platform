import { Context, Layer } from "effect";
import type { ModuleLayer } from "#ModuleLayer.ts";

// A description's replacements override the ports of its modules, so appModules reads them while a process composes them.
export const ModuleReplacements = Context.Reference<{ readonly layer: ModuleLayer }>("@shivaedev/server/ModuleReplacements", {
	defaultValue: () => ({ layer: Layer.empty }),
});
