import { Effect } from "effect";
import { samplePhoto } from "@shivaedev/test-kits/photos/sample.ts";
import { holdsShrinking } from "#test/adapters/holdsShrinking.ts";
import { untilShown } from "#test/adapters/untilShown.ts";
import { chooses, type Engine, pageOf } from "#test/diaryEngine.ts";

function elsewhere() {
	const link = Object.assign(document.createElement("a"), { href: "/uses", textContent: "Elsewhere" });
	document.querySelector("main")?.append(link);
}

// Nothing settles while the photo is held back, so the story waits for what the page shows.
export const savesWhilePhotoIsOnItsWay = Effect.fnUntraced(function* (engine: Engine) {
	const arrives = yield* engine.connection.holds();
	yield* chooses(engine, 1);
	yield* untilShown("[aria-label=Chosen] li");
	yield* pageOf(engine).click({ name: "Save", role: "button" });
	const words = pageOf(engine).text("form button[type=submit][aria-busy=true]");
	yield* arrives;
	yield* pageOf(engine).settle();
	return words;
});

export const leavesAndReturnsWhileItIsMadeSmall = Effect.fnUntraced(function* (engine: Engine) {
	const goesOn = yield* holdsShrinking();
	yield* chooses(engine, 1);
	yield* untilShown("[aria-label=Chosen] li");
	elsewhere();
	yield* pageOf(engine).click({ name: "Elsewhere", role: "link" });
	yield* untilShown("[aria-label=Composer]");
	window.history.back();
	yield* untilShown("[aria-label=Entries]");
	yield* goesOn;
	yield* pageOf(engine).settle();
});

export const removesWhileItIsMadeSmall = Effect.fnUntraced(function* (engine: Engine) {
	const goesOn = yield* holdsShrinking();
	yield* chooses(engine, 1);
	yield* untilShown("[aria-label=Chosen] li");
	yield* pageOf(engine).click({ name: "Remove photo 1", role: "button" });
	yield* goesOn;
	yield* pageOf(engine).settle();
});

export const closesWhileItIsMadeSmall = Effect.fnUntraced(function* (engine: Engine) {
	yield* holdsShrinking();
	yield* chooses(engine, 1);
	yield* untilShown("[aria-label=Chosen] li");
});

export const removesWhileItsEntryWaits = Effect.fnUntraced(function* (engine: Engine) {
	const goesOn = yield* holdsShrinking();
	yield* chooses(engine, 1);
	yield* untilShown("[aria-label=Chosen] li");
	yield* pageOf(engine).click({ name: "Save", role: "button" });
	yield* pageOf(engine).click({ name: "Remove photo 1", role: "button" });
	yield* goesOn;
	yield* pageOf(engine).settle();
});

export const leavesDuringRetry = Effect.fnUntraced(function* (engine: Engine) {
	const arrives = yield* engine.connection.holds();
	yield* pageOf(engine).click({ name: "Try again with photo 1", role: "button" });
	elsewhere();
	yield* pageOf(engine).click({ name: "Elsewhere", role: "link" });
	yield* untilShown("[aria-label=Composer]");
	yield* arrives;
	window.history.back();
	yield* untilShown("[aria-label=Entries]");
	yield* pageOf(engine).settle();
});

export const closesSheetWhilePhotoIsOnItsWay = Effect.fnUntraced(function* (engine: Engine) {
	const arrives = yield* engine.connection.holds();
	yield* pageOf(engine).click({ name: "Edit", role: "button" });
	yield* untilShown("[role=dialog] form");
	yield* engine.picker.gives([samplePhoto]);
	yield* pageOf(engine).within({ name: "Edit Solaris", role: "dialog" }).click({ name: "Add a photo", role: "button" });
	yield* untilShown("[role=dialog] [aria-label=Chosen] li");
	yield* pageOf(engine).click({ name: "Close", role: "button" });
	yield* pageOf(engine).gone("[role=dialog]");
	yield* arrives;
	yield* pageOf(engine).settle();
	return true;
});

export const signsOutWhileBytesAreRead = Effect.fnUntraced(function* (engine: Engine) {
	const gate = Promise.withResolvers<void>();
	const read = Promise.withResolvers<void>();
	const { arrayBuffer } = Blob.prototype;
	Object.assign(Blob.prototype, {
		async arrayBuffer(this: Blob) {
			read.resolve();
			await gate.promise;
			return arrayBuffer.call(this);
		},
	});
	yield* chooses(engine, 1);
	yield* untilShown("[aria-label=Chosen] li");
	yield* Effect.promise(() => read.promise);
	yield* pageOf(engine).becomes(null);
	yield* pageOf(engine).gone("[aria-label=Chosen]");
	gate.resolve();
	yield* pageOf(engine).settle();
	Object.assign(Blob.prototype, { arrayBuffer });
});
