import { Effect } from "effect";
import { installedPhone } from "@shivaedev/test-kits/native/installedPhone.ts";
import { drawnByReact } from "#test/shell/client/drawnByReact.tsx";
import { drawnBy } from "#test/shell/drawnBy.ts";
import type { ShellApp } from "#test/shell/nativeApp.ts";
import { drawnByEffectUi } from "#test/shell/ui/drawnByEffect.ts";

type Phone = Omit<Parameters<typeof installedPhone>[0], "client" | "start">;

// The phone with the notes app on it, drawn by the view library that the stories run for.
export const notesPhone = Effect.fnUntraced(function* (phone: Phone, appNow: () => ShellApp, retries: boolean) {
	return yield* drawnBy === "effect-ui"
		? installedPhone({ ...phone, start: drawnByEffectUi(appNow, retries, yield* Effect.scope) })
		: installedPhone({ ...phone, ...drawnByReact(appNow, retries) });
});
