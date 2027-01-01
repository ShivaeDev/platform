---
"@shivaedev/kit": minor
"@shivaedev/native": minor
"@shivaedev/quality": minor
"@shivaedev/test-kits": minor
---

### Added

- `@shivaedev/kit`: `BarcodeScanner` reads the barcode of a product through the camera. Safari and most computers need `zxing-wasm` beside it.
- `@shivaedev/native`: An app says under `asks` why it wants the camera and the microphone, and both phones get what they need for it. A purpose for either under `ios.purposes` still works.
- `@shivaedev/test-kits`: `fakeCamera` gives a story a camera and what stands in front of it.
- `@shivaedev/quality`: `imports/manifest` reports a module of ours without the package that it needs from the app, such as `BarcodeScanner` without `zxing-wasm` or the phone part `haptics` without its plugin.
