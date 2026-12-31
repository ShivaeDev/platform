import { type ReactNode, useEffect, useState } from "react";
import { returnPath } from "@shivaedev/client/returnPath.ts";

function replaceLocation(href: string): void {
	window.history.replaceState(null, "", href);
}

export function SessionHandoff({
	children,
	redirectTo,
	navigate = replaceLocation,
}: {
	readonly children?: ReactNode;
	readonly redirectTo: string | undefined;
	readonly navigate: ((href: string) => void) | undefined;
}): ReactNode {
	const [ready, setReady] = useState(redirectTo === undefined);
	// The signed-out router must finish unmounting before any history listener sees the destination.
	useEffect(() => {
		if (!ready && redirectTo !== undefined) {
			navigate(returnPath(redirectTo, window.location.href));
			setReady(true);
		}
	}, [ready, redirectTo, navigate]);
	return ready ? children : null;
}
