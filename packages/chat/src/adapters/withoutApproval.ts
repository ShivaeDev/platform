import type { Tool } from "effect/ai";

// Effect lets a tool wait for a yes, but AG-UI has no such question, so the tool would run without one. A wrong agent stops the app at its start.
export function withoutApproval<Tools extends Readonly<Record<string, Tool.Any>>>(tools: Tools): Tools {
	const asking = Object.values(tools).find(({ needsApproval }) => needsApproval !== undefined && needsApproval !== false);
	if (asking !== undefined) {
		throw new Error(
			`The tool ${asking.name} has needsApproval, but AG-UI has no such question, so nobody would be asked. Let the tool only propose, and draw a Button that does it.`,
		);
	}
	return tools;
}
