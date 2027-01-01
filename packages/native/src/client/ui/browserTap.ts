const TAP_MS = 8;

// A browser on an iPhone cannot vibrate, but a switch that turns gives the system's own tick.
function turnSwitch() {
	const label = document.createElement("label");
	const input = document.createElement("input");
	input.type = "checkbox";
	input.setAttribute("switch", "");
	label.ariaHidden = "true";
	label.style.display = "none";
	label.append(input);
	document.body.append(label);
	label.click();
	label.remove();
}

export function browserTap() {
	if ("vibrate" in navigator) {
		navigator.vibrate(TAP_MS);
	} else {
		turnSwitch();
	}
}
