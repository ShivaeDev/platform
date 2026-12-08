import { Cause, Option } from "effect";
import { useContext } from "react";
import { isForbidden } from "@shivaedev/errors/taxonomy.ts";
import { PermissionContext } from "#PermissionContext.ts";

export function usePermissionFailure<E>(cause: Option.Option<Cause.Cause<E>>): void {
	const context = useContext(PermissionContext);
	if (context !== undefined && Option.exists(Option.flatMap(cause, Cause.findErrorOption), isForbidden)) {
		context.refused();
	}
}
