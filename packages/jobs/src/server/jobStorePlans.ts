import { deadLetterResolutionPlan } from "#server/deadLetterResolutionPlan.ts";
import { deferralStorePlan } from "#server/deferralStorePlan.ts";
import { droppedAnnouncements } from "#server/droppedAnnouncements.ts";

export function jobStorePlans(schema: string): readonly string[] {
	return [deferralStorePlan(schema), deadLetterResolutionPlan(schema), droppedAnnouncements(schema)];
}
