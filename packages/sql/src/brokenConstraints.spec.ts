import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { constraints, itemStored } from "#test/constraints.ts";

constraints.it(
	"a broken constraint gives the application's own error, and the whole transaction is undone",
	[itemStored("Original", 1)],
	function* ({ insertItemWithoutQuantity, insertItems, storedItems }) {
		yield* outcomes([
			[
				"a taken name",
				() =>
					insertItems([
						{ name: "Must roll back", quantity: 2 },
						{ name: "Original", quantity: 3 },
					]),
				"failed with name taken",
			],
			["a missing parent", () => insertItems([{ name: "Orphan", parentId: -1, quantity: 1 }]), "failed with parent missing"],
			["a negative quantity", () => insertItems([{ name: "Invalid", quantity: -1 }]), "failed with invalid quantity"],
			[
				"a shelf that another item reaches",
				() =>
					insertItems([
						{ name: "Wide", quantity: 1, shelf: 1 },
						{ name: "Too close", quantity: 1, shelf: 2 },
					]),
				"failed with shelf taken",
			],
			["a constraint whose name PostgreSQL cuts off", () => insertItems([{ name: "n".repeat(41), quantity: 1 }]), "failed with name too long"],
			["a failure without a constraint of its own", () => insertItemWithoutQuantity(), "failed with storage unavailable"],
			["items", () => storedItems(), ["Original: 1"]],
		]);
	},
);

constraints.it(
	"a person who waits for someone taking the same name is told that it is taken",
	[],
	function* ({ insertItemsWhileNameLocked, storedItems }) {
		yield* outcomes([
			[
				"the transaction that waited",
				() =>
					insertItemsWhileNameLocked("Shared", [
						{ name: "Must roll back", quantity: 2 },
						{ name: "Shared", quantity: 3 },
					]),
				"failed with name taken",
			],
			["items", () => storedItems(), ["Shared: 1"]],
		]);
	},
);
