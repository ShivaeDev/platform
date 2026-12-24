import { useRouter, useSearch } from "@tanstack/react-router";
import { Predicate } from "effect";
import { isInvitation } from "#client/invitedPage.ts";

// Whether the sign-in or sign-up page is open because somebody followed an invitation.
export function useInvited(): boolean {
	const router = useRouter();
	const { returnTo }: { readonly returnTo?: unknown } = useSearch({ strict: false });
	return Predicate.isString(returnTo) && isInvitation(router, returnTo.replace(/[?#].*$/su, ""));
}
