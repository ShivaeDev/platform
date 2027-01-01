import { CHALK_COLOURS } from "#client/chalkColours.ts";
import { cachedCanvas } from "#client/painting/canvases.ts";

type Colour = keyof typeof CHALK_COLOURS;

const TEXTURE_SIZE_PX = 180;
const TEXTURE_PROPERTIES = { chalk: "--grain-chalk", pencil: "--grain-pencil", side: "--grain-side" };
type GrainyTool = keyof typeof TEXTURE_PROPERTIES;

function loadTexture(canvas: HTMLCanvasElement, tool: GrainyTool, onLoad: () => void) {
	const property = getComputedStyle(canvas).getPropertyValue(TEXTURE_PROPERTIES[tool]);
	const texture = new Image();
	texture.addEventListener("load", onLoad);
	texture.src = /url\("(?<url>.*)"\)/su.exec(property)?.groups?.url ?? "";
	return texture;
}

// Gives the stroke style that makes a line look like grainy chalk: a texture from the stylesheet in the colour of the line. Until the
// texture has loaded it is the plain colour, and `onLoad` tells the painter to paint again.
export function createGrain(canvas: HTMLCanvasElement, pixelRatio: number, onLoad: () => void) {
	const tileSize = Math.floor(TEXTURE_SIZE_PX * pixelRatio);
	const textures = {
		chalk: loadTexture(canvas, "chalk", onLoad),
		pencil: loadTexture(canvas, "pencil", onLoad),
		side: loadTexture(canvas, "side", onLoad),
	};
	function colouredTile(colour: Colour, tool: GrainyTool) {
		return cachedCanvas(`grain ${tool} ${colour} ${tileSize}`, tileSize, tileSize, (context) => {
			context.drawImage(textures[tool], 0, 0, tileSize, tileSize);
			context.globalCompositeOperation = "source-in";
			context.fillStyle = CHALK_COLOURS[colour];
			context.fillRect(0, 0, tileSize, tileSize);
		});
	}
	return (context: CanvasRenderingContext2D, colour: Colour, canvasScale: number, tool: GrainyTool) => {
		const hasLoaded = textures[tool].complete && textures[tool].naturalWidth > 0;
		const pattern = hasLoaded ? context.createPattern(colouredTile(colour, tool), "repeat") : null;
		const unscaled = new DOMMatrix().scale(1 / canvasScale);
		pattern?.setTransform(unscaled);
		return pattern ?? CHALK_COLOURS[colour];
	};
}
