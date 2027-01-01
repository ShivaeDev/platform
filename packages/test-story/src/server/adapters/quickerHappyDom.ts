import PropertyManager from "happy-dom/lib/css/declaration/property-manager/CSSPropertyManager.js";
import LabelElement from "happy-dom/lib/nodes/html-label-element/HTMLLabelElement.js";
import LabelElementUtility from "happy-dom/lib/nodes/html-label-element/HTMLLabelElementUtility.js";
import NodeList from "happy-dom/lib/nodes/node/NodeList.js";
import * as PropertySymbol from "happy-dom/lib/PropertySymbol.js";

function copied(fields: object) {
	const copy: Record<string, unknown> = {};
	for (const [name, field] of Object.entries(fields)) {
		copy[name] = typeof field === "object" ? { ...field } : field;
	}
	return copy;
}

class QuickerPropertyManager extends PropertyManager {
	override clone() {
		const names: object = Reflect.get(this, "definedPropertyNames");
		return Object.assign(new PropertyManager(), { definedPropertyNames: copied(names), properties: copied(this.properties) });
	}
}

// happy-dom copies the inherited styles of every ancestor with structuredClone, and searches the whole page again for the label of each field.
// Every look at a page does both for each element.
export function quickerHappyDom() {
	PropertyManager.prototype.clone = QuickerPropertyManager.prototype.clone;
	LabelElementUtility.getAssociatedLabelElements = (element) => {
		const labels = element.id !== "" && element.isConnected ? [...element.ownerDocument.querySelectorAll("label")] : [];
		const pointing = labels.filter(({ htmlFor }) => htmlFor === element.id);
		const around = element.parentElement?.closest("label");
		return new NodeList(PropertySymbol.illegalConstructor, around instanceof LabelElement ? [...pointing, around] : pointing);
	};
}
