export function showComputer(): void {
	Object.assign(window, { innerHeight: 900, innerWidth: 1440 });
	window.dispatchEvent(new Event("resize"));
}
