import type { ReactNode } from "react";
import { useFirstSettled } from "#client/adapters/useFirstSettled.ts";

export function Splash({ children }: { readonly children: ReactNode }) {
	const settled = useFirstSettled();
	return (
		<>
			<output aria-label="Splash screen">{settled ? "" : "One moment…"}</output>
			<div hidden={!settled}>{children}</div>
		</>
	);
}
