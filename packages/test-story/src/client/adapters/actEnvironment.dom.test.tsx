import { createRoot } from "react-dom/client";
import { expect, it } from "vitest";
import { reactAct } from "#client/reactAct.ts";

function Broken(): never {
	throw new Error("The page is broken");
}

it("the acts after one in which a page broke leave React's act environment as they found it", async () => {
	const before: unknown = Reflect.get(globalThis, "IS_REACT_ACT_ENVIRONMENT");
	const root = createRoot(document.createElement("div"));

	await expect(reactAct(async () => root.render(<Broken />))).rejects.toThrow("The page is broken");
	await reactAct(async () => root.unmount());
	await reactAct(async () => undefined);

	expect(Reflect.get(globalThis, "IS_REACT_ACT_ENVIRONMENT")).toBe(before);
});
