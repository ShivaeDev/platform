import type { act } from "react";
import { expect, it, vi } from "vitest";

const runs: typeof act = (callback: () => unknown) => Promise.resolve(callback());

async function loadCopy() {
	vi.resetModules();
	const { actEnvironment } = await import("#client/adapters/actEnvironment.ts");
	return actEnvironment(runs);
}

it("two copies of the module whose acts overlap leave React's act environment as they found it", async () => {
	const before: unknown = Reflect.get(globalThis, "IS_REACT_ACT_ENVIRONMENT");
	const first = await loadCopy();
	const second = await loadCopy();
	const held = Promise.withResolvers<void>();

	const outer = first(() => held.promise);
	const inner = second(() => outer);
	held.resolve();
	await inner;

	expect(Reflect.get(globalThis, "IS_REACT_ACT_ENVIRONMENT")).toBe(before);
});
