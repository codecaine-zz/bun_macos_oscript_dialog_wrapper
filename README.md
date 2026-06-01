# Bun macOS AppleScript Dialog Wrapper

A small demo repository showing how to invoke native macOS dialogs from Bun using AppleScript via `osascript`.

## What this project demonstrates

- macOS notification banners
- native alert dialogs
- secure password prompts
- multiline text input dialogs
- single-select and multi-select list pickers
- file/folder selection dialogs
- save-as dialogs
- application pickers
- URL pickers
- color pickers
- timed dialogs
- administrator privilege prompts with Touch ID / sudo

## Files

- `dialogs.ts` — AppleScript wrapper functions for macOS native dialogs.
- `index.ts` — demo script that exercises each dialog helper in sequence.

## Requirements

- macOS
- Bun installed

## Install

```bash
bun install
```

## Run the demo

```bash
bun run index.ts
```

## Notes

- The demo is interactive and will display multiple native macOS dialogs in order.
- Choose cancel/close actions to see how the wrapper returns `null` for canceled dialogs.
- The script uses Bun's `spawn` API to safely pipe AppleScript into `osascript` and avoid shell injection.

## Example usage

Import the wrapper and use one of the helper functions:

```ts
import * as mac from "./dialogs";

const alertResult = await mac.alert("Initialize Setup System?", {
  message: "This will demonstrate every available native UI component.",
  type: "informational",
  buttons: ["Cancel", "Let's Go"],
  defaultButton: "Let's Go",
});

console.log(alertResult);
```

## License

MIT
