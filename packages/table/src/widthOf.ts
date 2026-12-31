// A Chinese, Japanese or Korean letter is twice as wide, and a capital wider than a small one.
const PLAIN = /^[\u0020-\u0040\u005b-\u00ff]*$/u;

export function widthOf(text: string) {
	return PLAIN.test(text)
		? text.length
		: text.length
				+ (text.match(/[\u1100-\u11ff\u2e80-\ua4cf\uac00-\ud7af\uff00-\uff60]/gu)?.length ?? 0) * 0.8
				+ (text.match(/\p{Lu}/gu)?.length ?? 0) * 0.3;
}
