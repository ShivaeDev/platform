import { expect } from "vitest";
import { pendingSignal, waitScreen } from "#test/waitScreen.tsx";

waitScreen.it("names a button that never appears", [pendingSignal], function* ({ find }) {
	yield* find({ name: "Missing", role: "button" }, { timeout: 30 });
});

waitScreen.it("names a removal that never happens", [], function* ({ gone }) {
	yield* gone(".notice", { timeout: 30 });
});

waitScreen.it("names text that never appears", [], function* ({ findText }) {
	yield* findText("Missing message", { timeout: 30 });
});

waitScreen.it("names a redirect that never happens", [], function* ({ navigatedAway }) {
	yield* navigatedAway("https://identity.test/authorize", { timeout: 30 });
});

waitScreen.it("renders the next story normally", [], function* ({ click, text }) {
	yield* click({ name: "Reveal", role: "button" });

	expect(text(".ready")).toBe("Ready now");
});
