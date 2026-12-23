import { deadLetterResolutionPlan } from "#server/deadLetterResolutionPlan.ts";
import { deferralStorePlan } from "#server/deferralStorePlan.ts";
import { silencedAnnouncements } from "#server/silencedAnnouncements.ts";

export function jobStorePlans(schema: string): readonly string[] {
	return [deferralStorePlan(schema), deadLetterResolutionPlan(schema), silencedAnnouncements(schema)];
}
