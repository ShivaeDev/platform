export const postgresEntrypoint = ["/usr/bin/tini", "-g", "--", "/usr/local/bin/wrapper.sh"];
export const postgresCmd = ["postgres", "-p", "5432", "-c", "listen_addresses=*"];

export function postgresStartCommand() {
	const chain = [...postgresEntrypoint, ...postgresCmd].map((part) => JSON.stringify(part)).join(" ");
	return `/bin/sh -c 'last=0; while sleep 30; do now=$(date +%s); if [ "$(cat /sys/fs/cgroup/memory.current)" -gt 262144000 ] || [ $((now - last)) -ge 900 ]; then find "$PGDATA" -type f -exec dd iflag=nocache count=0 status=none if={} \\; 2>/dev/null; last=$now; fi; done & exec ${chain}'`;
}
