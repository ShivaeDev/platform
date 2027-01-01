import { rot13 } from "#modules/chalk/server/rot13.ts";

const LINK_PATTERN = /https?:|www\.|\b[a-z\d-]{2,}\.(?:com|net|org|io|dev|xyz|ru|cn|shop|app|co|de)\b/iu;
// Rotated by 13 letters, so that nobody has to read them in the code. A star stands for any ending.
const RUDE_WORDS = rot13(
	"shpx* fuvg* phag* ovgpu* anmv* uvgyre urvy encr* cbea* cravf qvpx pbpx chffl fyhg* juber* snt* avtt* ergneq* xlf sbgmr* uher* jvpuf* fpujhpugry*",
);
const RUDE_WORD_ALTERNATIVES = RUDE_WORDS.replaceAll(" ", "|").replaceAll("*", "\\w*");
const RUDE_WORD_PATTERN = new RegExp(`\\b(?:${RUDE_WORD_ALTERNATIVES})\\b`, "iu");

// Checks what a visitor writes on the page or calls their creature, before others can read it. It stops only links, which are mostly adverts,
// and the worst words. Visitors can wipe away whatever else they do not like.
export function isAllowedText(text: string) {
	return !(LINK_PATTERN.test(text) || RUDE_WORD_PATTERN.test(text));
}
