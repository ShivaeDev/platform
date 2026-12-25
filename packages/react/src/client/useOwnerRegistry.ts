import { RegistryContext } from "@effect/atom-react";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { useContext } from "react";
import { SignOutRegistryContext } from "#client/SignOutRegistryContext.ts";

// A session's own registry goes with it. What has to outlive the session belongs to the registry of the auth owner around it.
export function useOwnerRegistry(): AtomRegistry.AtomRegistry {
	const local = useContext(RegistryContext);
	return useContext(SignOutRegistryContext) ?? local;
}
