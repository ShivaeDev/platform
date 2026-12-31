interface Costed<File> {
	readonly file: File;
	readonly name: string;
	readonly project: string;
	readonly seconds: number;
}

function total(costs: readonly { readonly seconds: number }[]) {
	return costs.reduce((sum, { seconds }) => sum + seconds, 0);
}

// The workers of each shard load a project's modules again, so a project fills one shard before it goes on to the next. The largest comes last and fills the gaps.
export function projectShards<File>(costs: readonly Costed<File>[], count: number): readonly (readonly File[])[] {
	const shards = Array.from({ length: count }, (): { files: File[]; seconds: number } => ({ files: [], seconds: 0 }));
	function shortest() {
		return shards.reduce((a, b) => (a.seconds <= b.seconds ? a : b));
	}
	const sorted = costs.toSorted((a, b) => b.seconds - a.seconds || a.name.localeCompare(b.name, "en"));
	const share = total(sorted) / count;
	const projects = [...Map.groupBy(sorted, ({ project }) => project).values()].sort((a, b) => total(a) - total(b));
	for (const project of projects) {
		let shard = shortest();
		for (const { file, seconds } of project) {
			if (shard.seconds + seconds > share) {
				shard = shortest();
			}
			shard.files.push(file);
			shard.seconds += seconds;
		}
	}
	return shards.map(({ files }) => files);
}
