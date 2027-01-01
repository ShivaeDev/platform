import { rot13 } from "#modules/chalk/server/rot13.ts";

const LINK = /https?:|www\.|\b[a-z\d-]{2,}\.(?:com|net|org|io|dev|xyz|ru|cn|shop|app|co|de)\b/iu;
// Nobody who reads the code should have to read these. A star stands for any ending.
const RUDE_WORDS = rot13(
	"shpx* fuvg* phag* ovgpu* anmv* uvgyre urvy encr* cbea* cravf qvpx pbpx chffl fyhg* juber* snt* avtt* ergneq* xlf sbgmr* uher* jvpuf* fpujhpugry*",
);
const RUDE = new RegExp(`\\b(?:${RUDE_WORDS.replaceAll(" ", "|").replaceAll("*", "\\w*")})\\b`, "iu");

// Only the worst and the adverts. The rest is what the wiper is for.
export function isFine(words: string) {
	return !(LINK.test(words) || RUDE.test(words));
}
