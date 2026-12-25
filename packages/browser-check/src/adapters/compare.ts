import type { Browser } from "playwright";
import type { Difference } from "#Browser.ts";

interface Pair {
	readonly earlier: string;
	readonly now: string;
}

async function differenceInPage({ earlier, now }: Pair) {
	async function load(png: string) {
		const image = new Image();
		image.src = `data:image/png;base64,${png}`;
		await image.decode();
		return image;
	}
	const [before, after] = await Promise.all([load(earlier), load(now)]);
	const canvas = document.createElement("canvas");
	canvas.width = Math.max(before.width, after.width);
	canvas.height = Math.max(before.height, after.height);
	const context = canvas.getContext("2d", { willReadFrequently: true });
	if (context === null) {
		throw new Error("The browser gives no canvas to compare pictures on.");
	}
	context.drawImage(before, 0, 0);
	const old = context.getImageData(0, 0, canvas.width, canvas.height);
	context.clearRect(0, 0, canvas.width, canvas.height);
	context.drawImage(after, 0, 0);
	const picture = context.getImageData(0, 0, canvas.width, canvas.height);
	const oldPixels = new Uint32Array(old.data.buffer);
	const pixels = new Uint32Array(picture.data.buffer);
	const changed = 0xff_44_44_ff;
	let count = 0;
	for (const [index, pixel] of pixels.entries()) {
		if (pixel === oldPixels[index]) {
			// A quarter of each colour, fully opaque.
			pixels[index] = ((pixel >>> 2) & 0x00_3f_3f_3f) | 0xff_00_00_00;
		} else {
			pixels[index] = changed;
			count += 1;
		}
	}
	context.putImageData(picture, 0, 0);
	return { png: canvas.toDataURL("image/png").split(",")[1] ?? "", share: count / pixels.length };
}

export async function compare(browser: Browser, earlier: Uint8Array, now: Uint8Array): Promise<Difference> {
	const page = await browser.newPage();
	const { png, share } = await page.evaluate(differenceInPage, {
		earlier: Buffer.from(earlier).toString("base64"),
		now: Buffer.from(now).toString("base64"),
	});
	await page.close();
	return { picture: Buffer.from(png, "base64"), share };
}
