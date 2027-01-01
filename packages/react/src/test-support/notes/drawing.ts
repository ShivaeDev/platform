import type { Effect, Layer } from "effect";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import type { SessionRuntime } from "@shivaedev/client/authSession.ts";
import type { ClientOptions } from "@shivaedev/contract/ClientOptions.ts";
import type { ScreenAct } from "@shivaedev/test-story/server/adapters/screenAct.ts";
import type { AppParts } from "#test/notes/appParts.ts";
import type { BrowserAuth } from "#test/notes/browserAuth.ts";
import type { ScreenWork } from "#test/notes/screenWork.ts";

// What a tab needs to show the app, whichever view library draws it.
export interface Drawing {
	readonly auth: BrowserAuth;
	readonly device: Layer.Layer<never>;
	readonly early: string;
	readonly parts: AppParts;
	readonly path: string;
	readonly runtime: SessionRuntime;
	readonly socket: ClientOptions;
	readonly work: ScreenWork;
}

export interface Drawn {
	readonly act: ScreenAct;
	readonly announced: () => string | null | undefined;
	readonly history: { readonly go: (steps: number) => void; readonly location: { readonly href: string; readonly pathname: string } };
	readonly isCornerBehind: () => boolean;
	readonly noticesIn: () => Element | null;
	readonly sent: { readonly readout: () => unknown } | undefined;
	readonly view: { readonly container: HTMLElement; readonly registry: AtomRegistry; readonly unmount: Effect.Effect<void> };
}

// One that Effect UI is taking away stays in the page until its animation is over.
export const NOTICE = ":is([data-notice], .kit-notice):not([data-ending-style])";
