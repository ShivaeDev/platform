// From Android 12 a phone copies an app's data to the next one although the manifest allows no backup, unless the rules say no.
export function dataExtractionRules(): string {
	const places = ["root", "file", "database", "sharedpref", "external", "device_root", "device_file", "device_database", "device_sharedpref"];
	const nothing = places.map((domain) => `        <exclude domain="${domain}" path="." />`).join("\n");
	return `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
    <cloud-backup>
${nothing}
    </cloud-backup>
    <device-transfer>
${nothing}
    </device-transfer>
</data-extraction-rules>
`;
}
