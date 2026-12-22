import type { ReactNode } from "react";
import type { AppParts } from "#test/notes/appParts.ts";
import { Splash } from "#test/notes/Splash.tsx";

interface OpeningProps {
	readonly children: ReactNode;
	readonly parts: AppParts;
}

export function Opening({ children, parts }: OpeningProps) {
	if (!parts.own.has("splash screen")) {
		return children;
	}
	return <Splash>{children}</Splash>;
}
