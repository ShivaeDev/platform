export const postgresEntrypoint = ["/usr/bin/tini", "-g", "--", "/usr/local/bin/wrapper.sh"];
export const postgresCmd = ["postgres", "-p", "5432", "-c", "listen_addresses=*"];

// Railway bills the memory that Linux uses to cache files, and one table scan can fill hundreds of megabytes with it for good.
// Below 250 MiB the cache serves ordinary queries, so it is dropped only above that, or every 15 minutes. Only clean pages go.
export function postgresStartCommand() {
	const chain = [...postgresEntrypoint, ...postgresCmd].map((part) => JSON.stringify(part)).join(" ");
	return `/bin/sh -c 'last=0; while sleep 30; do now=$(date +%s); if [ "$(cat /sys/fs/cgroup/memory.current)" -gt 262144000 ] || [ $((now - last)) -ge 900 ]; then find "$PGDATA" -type f -exec dd iflag=nocache count=0 status=none if={} \\; 2>/dev/null; last=$now; fi; done & exec ${chain}'`;
}
