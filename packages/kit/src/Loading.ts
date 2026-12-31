import type { Html } from "effect/ui/html";
import { LoaderCircleIcon } from "@shivaedev/icon/LoaderCircleIcon.ts";

export interface LoadingOptions {
	readonly whole?: boolean | undefined;
}

export function Loading<M>(h: Html.H<M>, words = "Loading…", { whole = false }: LoadingOptions = {}) {
	return (whole ? h.main : h.div)
		.class("kit-state kit-loading")
		.children(LoaderCircleIcon(h), h.p.class("kit-state-words").attr("role", "status").children(words));
}
