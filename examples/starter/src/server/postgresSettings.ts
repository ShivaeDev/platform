import type { PostgresSettings } from "@shivaedev/sql/postgresSettings.ts";

// Tune these for the app's workload and memory budget; restart Postgres after changing startup-only settings.
export const postgresSettings = {
	"idle_in_transaction_session_timeout": "10min",
	"jit": "off",
	"log_lock_waits": "on",
	"log_min_duration_statement": "1s",
	// A slow query is logged without its values, which may be what people wrote.
	"log_parameter_max_length": "0",
	"max_connections": "50",
	"shared_buffers": "32MB",
} satisfies PostgresSettings;
