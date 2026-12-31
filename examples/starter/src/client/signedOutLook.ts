import type { Html } from "effect/ui/html";
import type { SignedOutScreen } from "@shivaedev/account/SignedOutScreen.ts";

export function signedOutLook<M>(h: Html.H<M>, { content, title }: SignedOutScreen) {
	return h.main.class("mx-auto w-full max-w-md space-y-6 px-4 py-12").children(h.h1.class("text-3xl font-semibold").children(title), content);
}
