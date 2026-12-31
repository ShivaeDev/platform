const LINK = /https?:|www\.|\b[a-z\d-]{2,}\.(?:com|net|org|io|dev|xyz|ru|cn|shop|app|co|de)\b/iu;
const RUDE =
	/\b(?:fuck\w*|shit\w*|cunt\w*|bitch\w*|nazi\w*|hitler|heil|rape\w*|porn\w*|penis|dick|cock|pussy|slut\w*|whore\w*|fag\w*|nigg\w*|retard\w*|kys|fotze\w*|hure\w*|wichs\w*|schwuchtel\w*)\b/iu;

// Only the worst and the adverts. The rest is what the wiper is for.
export function isFine(words: string) {
	return !(LINK.test(words) || RUDE.test(words));
}
