import { isForOfStatement, type Node } from "@typescript/native/ast";

export type Origin =
	"factory" | "kit" | "story" | "plain" | "suite" | "vitest" | "stories" | "effectFactory" | "effectKit" | "function" | readonly Origin[] | undefined;

export function commonOrigin(values: readonly Origin[]): Origin {
	const first = values[0];
	if (values.every((value) => value === first)) {
		return first;
	}
	if (typeof first !== "object" || !values.every((value) => typeof value === "object" && value.length === first.length)) {
		return undefined;
	}
	return first.map((_, index) => commonOrigin(values.map((value) => (typeof value === "object" ? value[index] : undefined))));
}

export function iterationOrigin(node: Node, origin: (node: Node) => Origin): Origin {
	const loop = node.parent.parent;
	const values = isForOfStatement(loop) ? origin(loop.expression) : undefined;
	return typeof values === "object" ? commonOrigin(values) : undefined;
}
