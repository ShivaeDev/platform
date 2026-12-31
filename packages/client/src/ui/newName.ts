let given = 0;

// Another one each time, also after a reload, because the browser's history keeps names from before it.
export function newName(): string {
	given += 1;
	return `${performance.timeOrigin} ${given}`;
}
