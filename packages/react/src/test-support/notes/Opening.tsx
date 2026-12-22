import type { ReactNode } from "react";
import type { AppConnection } from "#client/app.ts";
import type { AppParts } from "#test/notes/appParts.ts";
import { Splash } from "#test/notes/Splash.tsx";

interface OpeningProps {
	readonly children: ReactNode;
	readonly connection: () => AppConnection;
	readonly parts: AppParts;
}

export function Opening({ children, connection, parts }: OpeningProps) {
	if (!parts.own.has("splash screen")) {
		return children;
	}
	return <Splash connection={connection()}>{children}</Splash>;
}
