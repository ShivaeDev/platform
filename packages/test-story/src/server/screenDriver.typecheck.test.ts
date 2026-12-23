import type { Effect } from "effect";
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
});

it("exposes a missing sync Effect, and a missing pending signal, in the sync error channel", () => {
	expectTypeOf(screenDriver({ ...options, pending: () => false }).sync()).toEqualTypeOf<Effect.Effect<void, MissingScreenSync>>();
	expectTypeOf(screenDriver(options).sync()).toEqualTypeOf<Effect.Effect<void, MissingScreenPending | MissingScreenSync>>();
	expectTypeOf(screenDriver(options).within("section").sync()).toEqualTypeOf<Effect.Effect<void, MissingScreenPending | MissingScreenSync>>();
});

it("names fields by label in field verbs and takes either target shape elsewhere", () => {
	const driver = screenDriver({ ...options, pending: () => false });
	const button = { name: "Save", role: "button" } as const;
	expectTypeOf(driver.enter).parameter(0).toEqualTypeOf<ScreenFieldTarget>();
	expectTypeOf(driver.value).parameter(0).toEqualTypeOf<ScreenFieldTarget>();
	expectTypeOf(driver.blur).parameter(0).toEqualTypeOf<ScreenFieldTarget>();
	expectTypeOf(driver.focus).parameter(0).toEqualTypeOf<ScreenFieldTarget>();
	expectTypeOf(driver.select).parameter(0).toEqualTypeOf<ScreenFieldTarget>();
	expectTypeOf(driver.selection).parameter(0).toEqualTypeOf<ScreenFieldTarget>();
	expectTypeOf(driver.fieldError).parameter(0).toEqualTypeOf<ScreenFieldTarget>();
	expectTypeOf(driver.click).parameter(0).toEqualTypeOf<ScreenTarget>();
	expectTypeOf(driver.find).parameter(0).toEqualTypeOf<ScreenTarget>();
	expectTypeOf(driver.pressKey).parameter(0).toEqualTypeOf<ScreenTarget>();
	// @ts-expect-error A field verb names its field by label, not by role.
	driver.enter(button, "alice");
});

it("finds a dialog by selector or role and name, never by label", () => {
	const driver = screenDriver({ ...options, pending: () => false });
	expectTypeOf(driver.dialog).parameter(0).toEqualTypeOf<string | { readonly role: string; readonly name: string | RegExp }>();
	function byLabel() {
		// @ts-expect-error A label names a native form field, never a dialog.
		return driver.dialog({ label: "Preferences" });
	}
	expectTypeOf(byLabel).toBeFunction();
});
