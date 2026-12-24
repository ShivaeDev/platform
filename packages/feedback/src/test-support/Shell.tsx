import { type AnyRouter, useRouter } from "@tanstack/react-router";
import { Children, type ReactNode } from "react";
import type { ModuleParts } from "@shivaedev/react/client/module.ts";

// Shows what the modules lay over every page, as an app's own frame does.
export function Shell({ children }: { readonly children: ReactNode }) {
	const modules: readonly ModuleParts[] = useRouter<AnyRouter>().options.context?.modules ?? [];
	return (
		<>
			{children}
			{Children.toArray(modules.map(({ overlays }) => overlays))}
		</>
	);
}
