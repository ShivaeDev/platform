// Whether the phone lies on its side. The window's width alone does not say, because an iPhone zooms into a field the person touches.
export function liesDown(): boolean {
	return window.innerWidth > window.innerHeight;
}
