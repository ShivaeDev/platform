import { DateTime, Schema } from "effect";
import { Model } from "effect/schema";

export class PullRequest extends Model.Class<PullRequest>("PullRequest")({
	id: Schema.Int,
	title: Schema.String,
	"updated_at": Schema.DateTimeUtcFromDate,
}) {}
export function pull(hour: number, id = 1) {
	return {
		id,
		title: `Revision ${hour}`,
		"updated_at": DateTime.makeUnsafe(`2026-10-25T${String(hour).padStart(2, "0")}:00:00Z`),
	};
}
export const syncOptions = {
	updateColumns: ["title", "updated_at"],
	updateWhere: { "updated_at": { lt: { excluded: "updated_at" } } },
} as const;
