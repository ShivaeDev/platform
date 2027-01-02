export function lookIcon(look: string): string {
	return `push_icon_${look}`;
}

// PushSeal.swift makes the same name from "look/picture".
export function lookPicture(look: string, picture: string): string {
	return `push_picture_${look}__${picture}`;
}
