import { type BucketKey, type ItemKey, invalidationKeys } from "@shivaedev/changes/keys.ts";
import { type AnnouncementOptions, invalidateOnCommit } from "#transact.ts";

export interface ChangeDeclaration {
	readonly record: (options?: AnnouncementOptions) => ReturnType<typeof invalidateOnCommit>;
}

export function changes(covers: Readonly<Record<string, readonly (ItemKey | BucketKey)[]>>): ChangeDeclaration {
	const keys = invalidationKeys(Object.values(covers).flat());
	return { record: (options) => invalidateOnCommit(keys, options) };
}
