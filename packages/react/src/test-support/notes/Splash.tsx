import type { ReactNode } from "react";
import { useFirstSettled } from "#client/adapters/useFirstSettled.ts";
import type { AppConnection } from "#client/app.ts";

export function Splash({ children, connection }: { readonly children: ReactNode; readonly connection: AppConnection }) {
	const settled = useFirstSettled(connection);
	return (
		<>
			<output aria-label="Splash screen">{settled ? "" : "One moment…"}</output>
			<div hidden={!settled}>{children}</div>
		</>
	);
}
