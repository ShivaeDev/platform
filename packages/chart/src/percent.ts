export function percent(share: number) {
	return `${Math.round(share * 100_000) / 1000}%`;
}
