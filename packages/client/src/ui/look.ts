import * as Atom from "effect/reactivity/Atom";
import { UiAtom, type View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Loading } from "@shivaedev/kit/Loading.ts";
import { type FailureView, failureView } from "#ui/failureView.ts";
import type { UnexpectedWords } from "#ui/toldFailure.ts";

export type LoadingView = <Msg>(h: Html.H<Msg>) => View.Content<Msg>;

export interface LookOfReads {
	readonly failure: FailureView;
	readonly loading: LoadingView;
	readonly words: UnexpectedWords;
}

export const defaultLook: LookOfReads = {
	failure: failureView,
	loading: (h) => Loading(h),
	words: ({ message }) => message,
};

// How the app shows what is on its way or cannot be read, for every view of a query under it.
export const lookOfReads = Atom.keepAlive(Atom.make(defaultLook));

export const Look = UiAtom.share(lookOfReads, { name: "Look" });
