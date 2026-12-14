function channels(color: string): readonly [red: number, green: number, blue: number] {
	const value = Number.parseInt(color.slice(1), 16);
	return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

// Whether dark text and icons read better than light ones on the color, by its perceived brightness.
export function isLight(color: string): boolean {
	const [red, green, blue] = channels(color);
	return red * 0.299 + green * 0.587 + blue * 0.114 > 127.5;
}

export function storyboardColor(color: string): string {
	const [red, green, blue] = channels(color).map((channel) => (channel / 255).toFixed(10));
	return `red="${red}" green="${green}" blue="${blue}" alpha="1" colorSpace="custom" customColorSpace="sRGB"`;
}
