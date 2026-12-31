import { Tool } from "effect/ai";
import { expect, it } from "vitest";
import { withoutApproval } from "#adapters/withoutApproval.ts";

it("a tool that wants a yes is refused where the agent is made, because it would run without one", () => {
	const removeAll = Tool.make("removeAll", { needsApproval: true });

	expect(() => withoutApproval({ removeAll })).toThrow(/removeAll has needsApproval.*Button/u);
});
