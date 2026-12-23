import { quotedSchema } from "#server/storedRows.ts";

// Releases up to 0.80 announced every job change to listeners that no application had. A database that one of them installed still does until this drops the trigger.
export function droppedAnnouncements(schema: string): string {
	const quoted = quotedSchema(schema);
	const jobTable = `${quoted}.job`.replaceAll("'", "''");
	const body = `BEGIN
		IF EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid = '${jobTable}'::regclass AND tgname = 'effect_job_changed') THEN
			DROP TRIGGER effect_job_changed ON ${quoted}.job;
		END IF;
		DROP FUNCTION IF EXISTS ${quoted}.effect_job_changed();
	END`;
	return `DO '${body.replaceAll("'", "''")}'`;
}
