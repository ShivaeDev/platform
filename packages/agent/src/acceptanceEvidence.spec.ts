import { expect } from "@effect/vitest";
import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { runRegistry } from "#test/runRegistry.ts";

runRegistry.it(
	"a claimed operation whose backend stops before any evidence reconciles as uncertain with the backend's reason",
	[],
	function* ({ claim, reconcile, unknownReason }) {
		yield* claim("change");

		expect(yield* reconcile("change")).toStrictEqual({ operationId: "change", reason: yield* unknownReason(), type: "uncertain" });
	},
);

runRegistry.it("registering a run before acknowledgement records no acceptance", [], function* ({ claim, lookup, open, reconcile }) {
	yield* claim("change");
	yield* open("change");

	yield* outcomes([
		["live run", () => lookup("change", "run:change"), "live change"],
		["reconciliation", () => reconcile("change"), { operationId: "change", type: "uncertain" }],
	]);
});

runRegistry.it(
	"an acknowledged run reconciles as accepted after its scope closes and it is no longer live",
	[],
	function* ({ acknowledge, claim, closeRun, lookup, open, reconcile }) {
		yield* claim("change");
		yield* open("change");
		yield* acknowledge("change");
		yield* closeRun("change");

		yield* outcomes([
			["live run", () => lookup("change", "run:change"), "run is not open in this backend scope"],
			[
				"reconciliation",
				() => reconcile("change"),
				{ receipt: { backend: "scripted", operationId: "change", reference: { value: "run:change", version: 1 } }, type: "accepted" },
			],
		]);
	},
);

runRegistry.it("a refused submission reconciles as not accepted with the provider's evidence", [], function* ({ claim, reconcile, refuse }) {
	yield* claim("change");
	yield* refuse("change", "provider refused text");

	expect(yield* reconcile("change")).toStrictEqual({ evidence: "provider refused text", operationId: "change", type: "not-accepted" });
});

runRegistry.it("a second claim for the same operation fails and points to reconciliation", [], function* ({ claim }) {
	yield* claim("change");

	expect(yield* claim("change")).toBe("scripted: operation already attempted; reconcile instead");
});

runRegistry.it("a lookup with another backend's name or a different reference finds no live run", [], function* ({ claim, lookup, open }) {
	yield* claim("change");
	yield* open("change");

	yield* outcomes([
		["other backend", () => lookup("change", "run:change", "other"), "run is not open in this backend scope"],
		["other reference", () => lookup("change", "run:other"), "run is not open in this backend scope"],
	]);
});
