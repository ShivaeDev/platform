import { isForOfStatement, type Node } from "@typescript/native/ast";

export type Origin = "factory" | "function" | "kit" | "story" | "suite" | readonly Origin[] | undefined;

export function commonOrigin(values: readonly Origin[]): Origin {
	const first = values[0];
	if (values.every((value) => value === first)) {
		return first;
	}
	return typeof first === "object"
		? first.map((_, index) => commonOrigin(values.map((value) => (typeof value === "object" ? value[index] : undefined))))
		: undefined;
}

export function iterationOrigin(node: Node, origin: (node: Node) => Origin): Origin {
	const loop = node.parent.parent;
	const values = isForOfStatement(loop) ? origin(loop.expression) : undefined;
	return typeof values === "object" ? commonOrigin(values) : undefined;
}
