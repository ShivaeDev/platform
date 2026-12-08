import type { Effect, Stream } from "effect";
import { expectTypeOf, it } from "vitest";
import {
	type MissingScreenPending,
	type MissingScreenSync,
	type ScreenDriver,
	type ScreenDriverOptions,
	type ScreenFieldTarget,
	type ScreenTarget,
	screenDriver,
} from "#server/screenDriver.ts";
import type { ScreenSignal } from "#server/screenSignal.ts";

const options: ScreenDriverOptions = {
	root: () => document.body,
	tell: () => undefined,
};

it("keeps settlement infallible when the pending signal is supplied", () => {
	const driver = screenDriver({ ...options, pending: () => false });
	expectTypeOf(driver).toEqualTypeOf<ScreenDriver>();
	expectTypeOf(driver.within("section")).toEqualTypeOf<ScreenDriver>();
	expectTypeOf(driver.dialog("dialog")).toEqualTypeOf<ScreenDriver>();
	expectTypeOf(driver.settle()).toEqualTypeOf<Effect.Effect<void>>();
});

it("exposes missing pending in the settlement error channel", () => {
	const driver = screenDriver(options);
	expectTypeOf(driver.settle()).toEqualTypeOf<Effect.Effect<void, MissingScreenPending>>();
	expectTypeOf(driver.within("section").settle()).toEqualTypeOf<Effect.Effect<void, MissingScreenPending>>();
	expectTypeOf(driver.dialog("dialog").settle()).toEqualTypeOf<Effect.Effect<void, MissingScreenPending>>();
	expectTypeOf(screenDriver({ root: options.root, tell: options.tell }).settle()).toEqualTypeOf<Effect.Effect<void, MissingScreenPending>>();
});

it("keeps settlement infallible when a screen signal is supplied", () => {
	function forActivity(pending: ScreenSignal) {
		return screenDriver({ ...options, pending });
	}
	expectTypeOf<ReturnType<typeof forActivity>>().toEqualTypeOf<ScreenDriver>();
});

it("keeps settlement infallible with a native pending stream", () => {
	function forPending(pending: Stream.Stream<boolean>) {
		return screenDriver({ ...options, pending });
	}
	expectTypeOf<ReturnType<typeof forPending>>().toEqualTypeOf<ScreenDriver>();
	expectTypeOf<ReturnType<ReturnType<typeof forPending>["settle"]>>().toEqualTypeOf<Effect.Effect<void>>();
});

it("keeps settlement typed with activity and combined completion sources", () => {
	function combined(activity: ScreenSignal, pending: Stream.Stream<boolean>, transport: Stream.Stream<boolean>) {
		return screenDriver({ ...options, activity, pending, transport });
	}
	function activityOnly(activity: ScreenSignal) {
		return screenDriver({ ...options, activity });
	}
	function transportOnly(transport: Stream.Stream<boolean>) {
		return screenDriver({ ...options, transport });
	}
	expectTypeOf<ReturnType<typeof combined>>().toEqualTypeOf<ScreenDriver>();
	expectTypeOf<ReturnType<typeof activityOnly>>().toEqualTypeOf<ScreenDriver>();
	expectTypeOf<ReturnType<typeof transportOnly>>().toEqualTypeOf<ScreenDriver>();
});

it("exposes a missing sync Effect, and a missing pending signal, in the sync error channel", () => {
	expectTypeOf(screenDriver({ ...options, pending: () => false }).sync()).toEqualTypeOf<Effect.Effect<void, MissingScreenSync>>();
	expectTypeOf(screenDriver(options).sync()).toEqualTypeOf<Effect.Effect<void, MissingScreenPending | MissingScreenSync>>();
	expectTypeOf(screenDriver(options).within("section").sync()).toEqualTypeOf<Effect.Effect<void, MissingScreenPending | MissingScreenSync>>();
});

it("names fields by label in field verbs and other targets by role", () => {
	const driver = screenDriver({ ...options, pending: () => false });
	const field = { label: "Password" } as const;
	const button = { name: "Save", role: "button" } as const;
	expectTypeOf(driver.enter).parameter(0).toEqualTypeOf<ScreenFieldTarget>();
	expectTypeOf(driver.value).parameter(0).toEqualTypeOf<ScreenFieldTarget>();
	expectTypeOf(driver.blur).parameter(0).toEqualTypeOf<ScreenFieldTarget>();
	expectTypeOf(driver.focus).parameter(0).toEqualTypeOf<ScreenFieldTarget>();
	expectTypeOf(driver.select).parameter(0).toEqualTypeOf<ScreenFieldTarget>();
	expectTypeOf(driver.selection).parameter(0).toEqualTypeOf<ScreenFieldTarget>();
	expectTypeOf(driver.click).parameter(0).toEqualTypeOf<ScreenTarget>();
	expectTypeOf(driver.click).parameter(0).not.toExtend<typeof field>();
	expectTypeOf(driver.enter).parameter(0).not.toExtend<typeof button>();
	// @ts-expect-error A label names a field, so click-style verbs refuse it.
	driver.click(field);
	// @ts-expect-error A field verb names its field by label, not by role.
	driver.enter(button, "alice");
});
