import type { DiscordDirectory } from "#discord/directory.ts";

// Every thread here is unlocked, and a message sent in an unlocked archived thread unarchives it.
export function unarchive(directory: DiscordDirectory, channel: string) {
	const thread = directory.threads.get(channel);
	if (thread?.archivedAt !== undefined) {
		const { archivedAt: _archived, ...active } = thread;
		directory.threads.set(channel, active);
	}
}
