// A store takes a build number once, and phones only update to a higher one.
export function usedBuild(store: string, build: number, highest: number): readonly string[] {
	return build <= highest ? [`Choose --build ${highest + 1} or higher; ${store} already has build ${highest}`] : [];
}
