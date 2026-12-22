import { Layer } from "effect";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { expect, it } from "vitest";
import { noticeStore } from "#noticeStore.ts";

it("an app that gives up its registry while notices still show closes them without an error", () => {
	const registry = AtomRegistry.make();
	const store = noticeStore(registry, Atom.runtime(Layer.empty));
	store.open();
	store.publish({ message: "Deleted Buy milk" }, "success");
	registry.dispose();

	expect(store.close).not.toThrow();
});
