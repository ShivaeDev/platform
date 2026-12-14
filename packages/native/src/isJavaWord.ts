const WORDS =
	"abstract assert boolean break byte case catch char class const continue default do double else enum extends false final finally float for goto if implements import instanceof int interface long native new null package private protected public return short static strictfp super switch synchronized this throw throws transient true try void volatile while";

// Whether Java keeps the name for itself, so that no part of a package's name can be it.
export function isJavaWord(name: string): boolean {
	return WORDS.split(" ").includes(name);
}
