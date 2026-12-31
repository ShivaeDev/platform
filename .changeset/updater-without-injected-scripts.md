---
"@shivaedev/native": patch
---

### Fixed

- The `@capgo/capacitor-updater` peer moves from 9.1.8 to 9.1.9, which no longer puts scripts into the page from native code on the iPhone or inspects its own objects at run time. Its maker changed this because apps were rejected under App Store rule 2.5.2. Install `@capgo/capacitor-updater@9.1.9` and make a new store build with `release ios`, or run `sync` first if you build in Xcode yourself.
