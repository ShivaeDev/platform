import * as Atom from "effect/reactivity/Atom";
import { loadPhoto } from "#client/loadPhoto.ts";

// All places that show a photo share one load. A photo may be private and the right to see it may end, so it is never written to the device and is forgotten when the last of them leaves the page.
export const pictureOf = Atom.family((id: string) => Atom.make(loadPhoto(id)).pipe(Atom.setIdleTTL(0)));
