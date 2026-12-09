import { type ReactNode, useState } from "react";

export function StatusScreen({ exposes }: { readonly exposes: (update: (status: string) => void) => void }): ReactNode {
	const [status, setStatus] = useState("waiting");
	exposes(setStatus);
	return <output>{status}</output>;
}
