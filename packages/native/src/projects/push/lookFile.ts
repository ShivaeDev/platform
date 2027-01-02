export function lookIcon(look: string): string {
	return `push_icon_${look}`;
}

export function lookPicture(look: string, picture: string): string {
	return `push_picture_${look}__${picture}`;
}
