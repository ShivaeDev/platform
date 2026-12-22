import { useConnectionStatus } from "#client/useConnectionStatus.ts";

export function Connection() {
	const status = useConnectionStatus();
	return <output aria-label="Connection">{status === "live" ? "" : "Reconnecting…"}</output>;
}
