import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { PushRegistration } from "@shivaedev/push/wire.ts";
import type { PushFailed } from "#client/PushFailed.ts";
import { pageValue } from "#client/pageValue.ts";

// It is unavailable where the app has no notifications to offer and until the phone has answered. With off nobody has asked the person yet,
// with denied the person said no, and with on the app's server needs the registration, which is another one once the phone has changed it.
export type PushPermission =
	| { readonly status: "unavailable" }
	| { readonly status: "off" }
	| { readonly status: "denied" }
	| { readonly registration: PushRegistration; readonly status: "on" };

type Asked = Effect.Effect<PushRegistration | "denied" | "unavailable", PushFailed>;

const UNAVAILABLE: PushPermission = { status: "unavailable" };
const nowhere: Asked = Effect.succeed("unavailable");

const shown = pageValue<PushPermission>(UNAVAILABLE);
let ask = nowhere;

// Whether this phone takes notifications of the app. It stays "unavailable" on the web and in an app without the push part. Only the action
// below lets the phone ask the person.
export const pushPermission: Atom.Atom<PushPermission> = shown.atom;

export const askForPush = Atom.fn<void>()(() => Effect.suspend(() => ask));

export function offerPush(asked: Asked) {
	return Effect.acquireRelease(
		Effect.sync(() => {
			ask = asked;
			return shown.set;
		}),
		() =>
			Effect.sync(() => {
				ask = nowhere;
				shown.set(UNAVAILABLE);
			}),
	);
}
