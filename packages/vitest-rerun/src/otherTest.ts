interface Collected {
	readonly id: string;
	readonly name: string;
	readonly tasks?: readonly Collected[];
	readonly type: string;
}

function identities(tasks: readonly Collected[]): Map<string, string> {
	return new Map(tasks.flatMap((task) => [[`${task.id} ${task.type} ${task.name}`, task.name], ...identities(task.tasks ?? [])]));
}

// An ID is the task's position in its file, so a test that moved or was renamed can carry another test's ID.
export function otherTest(original: readonly Collected[], rerun: readonly Collected[]): string | undefined {
	const [before, after] = [identities(original), identities(rerun)];
	const lost = [...before].find(([identity]) => !after.has(identity));
	const gained = [...after].find(([identity]) => !before.has(identity));
	return (gained ?? lost)?.[1];
}
