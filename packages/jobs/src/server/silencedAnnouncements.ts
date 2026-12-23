import { quotedSchema } from "#server/storedRows.ts";

// Releases up to 0.80 announced every job change to listeners that no application had, and refuse to start on a database without the trigger.
// It stays but is off, so a host of such a release still restarts when the deploy after it failed.
export function silencedAnnouncements(schema: string): string {
	const quoted = quotedSchema(schema);
	const jobTable = `${quoted}.job`.replaceAll("'", "''");
	const body = `BEGIN
		IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = '${jobTable}'::regclass AND tgname = 'effect_job_changed' AND tgenabled <> 'D') THEN
			ALTER TABLE ${quoted}.job DISABLE TRIGGER effect_job_changed;
		END IF;
	END`;
	return `DO '${body.replaceAll("'", "''")}'`;
}
