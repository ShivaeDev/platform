import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { PushRegistration } from "@shivaedev/push/wire.ts";
import type { NativeFailed } from "#client/NativeFailed.ts";
import { pageOffer } from "#client/pageOffer.ts";

// It is unavailable where the app has no notifications to offer and until the phone has answered. With off nobody has asked the person yet,
// with denied the person said no, and with on the app's server needs the registration, which is another one once the phone has changed it.
export type PushPermission =
	| { readonly status: "unavailable" }
	| { readonly status: "off" }
	| { readonly status: "denied" }
	| { readonly registration: PushRegistration; readonly status: "on" };

type Asked = PushRegistration | "denied" | "unavailable";

const offered = pageOffer<PushPermission, Asked, NativeFailed>({ status: "unavailable" }, Effect.succeed("unavailable"));
export const offerPush = offered.offer;

// Whether this phone takes notifications of the app. It stays "unavailable" on the web and in an app without the push part. Only the action
// below lets the phone ask the person.
export const pushPermission: Atom.Atom<PushPermission> = offered.atom;

export const askedForPush = offered.act;

export const askForPush = Atom.fn<void>()(() => askedForPush);
