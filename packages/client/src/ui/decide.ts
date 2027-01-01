import type { Permission } from "@shivaedev/access/permission.ts";
import type { RememberedSession } from "@shivaedev/identity/client/SessionMemory.ts";
import { can } from "#can.ts";
import { returnPath } from "#returnPath.ts";

export type Audience = "anybody" | "invited" | "signedIn" | "signedOut" | LeadsTo | { readonly permission: Permission };

export type LeadsTo = (session: RememberedSession) => string | undefined;

export type Visitor =
	| { readonly _tag: "Unknown"; readonly failed: boolean }
	| { readonly _tag: "SignedOut"; readonly leaving: boolean }
	| { readonly _tag: "SignedIn"; readonly checking: boolean; readonly session: RememberedSession };

export type Decision =
	{ readonly _tag: "Go"; readonly href: string } | { readonly _tag: "Missing" } | { readonly _tag: "Show" } | { readonly _tag: "Wait" };

export const SIGN_IN = "/sign-in";
export const SIGN_UP = "/sign-up";
const NO_ORIGIN = "http://origin.invalid";
const wait: Decision = { _tag: "Wait" };
const show: Decision = { _tag: "Show" };
const missing: Decision = { _tag: "Missing" };

function go(href: string): Decision {
	return { _tag: "Go", href };
}

function wanted(url: string): string {
	return returnPath(new URL(url, NO_ORIGIN).searchParams.get("returnTo") ?? "/", NO_ORIGIN);
}

function toSignIn(page: string, url: string): Decision {
	return go(url === "/" ? page : `${page}?${new URLSearchParams({ returnTo: url })}`);
}

function forPerson(audience: Audience, { checking, session }: Extract<Visitor, { _tag: "SignedIn" }>, url: string): Decision {
	if (audience === "signedOut") {
		// A session that may be over waits here for the answer, because this page would send it on at once.
		return checking ? wait : go(wanted(url));
	}
	if (typeof audience === "function") {
		const href = audience(session);
		return href === undefined || href === url ? missing : go(href);
	}
	return typeof audience === "object" && !can(session, audience.permission) ? missing : show;
}

// What a page does for whoever is there. `signUp` says whether the app has a page to sign up, where somebody new follows an invitation to.
// `home` is where "/" leads, which is another address in an app that redirects it.
export function decide(audience: Audience, visitor: Visitor, url: string, signUp: boolean, home = "/"): Decision {
	if (visitor._tag === "SignedIn") {
		return forPerson(audience, visitor, url);
	}
	if (audience === "anybody" || (audience === "signedOut" && !(visitor._tag === "Unknown" && visitor.failed))) {
		return show;
	}
	if (visitor._tag === "Unknown") {
		return wait;
	}
	if (visitor.leaving) {
		return go(url === home ? SIGN_IN : home);
	}
	return toSignIn(audience === "invited" && signUp ? SIGN_UP : SIGN_IN, url);
}
