# Jot pad

A quick notepad and to-do list in one. Type, dictate or paste whatever is on your mind, and it gets saved and filed under **To do**, **Ideas** or a section you made.

The whole app is one HTML file with no dependencies and no build step. It works in any modern browser. Run as a [Claude](https://claude.ai) artifact and installed from the Claude desktop app, it also shrinks to a small floating pill.

<p>
  <img src="docs/pad.png" width="320" alt="Jot pad with notes under To do, Ideas and a Garden section">
  <img src="docs/preview.png" width="256" alt="The hover preview listing recent notes">
</p>

## Features

- **Quick capture:** press Enter to save. Each note becomes a to-do or an idea, and due dates like "tomorrow" or "Jan 5" are picked up.
- **Split up:** turns a block of text into separate to-dos and ideas.
- **Sections:** make your own, and drag notes up, down and between them.
- **Floating pill (installed app):** hover for recent notes, click to open. It snaps to corners and edges.
- **Undo** for changes, plus search, and light and dark themes.

## Which version do you want?

| | In a browser | As a Claude artifact |
|---|---|---|
| Notes, to-dos, sections, dragging | Yes | Yes |
| Saving | Only in that browser | Your Claude account |
| Sorting and Split up | Basic, by keywords and lines | Done by Claude |
| Dictation | Your computer's own | Claude's in the Claude app, <kbd>Win</kbd>+<kbd>H</kbd> in the pill |
| Floating pill, shortcut, tray icon | No | Yes, once installed |

## Use it in a browser

1. Press **Code > Download ZIP** above and unzip it.
2. Open `index.html`.

Notes stay in that browser on that computer. Clearing the browser's site data deletes them.

## Get the full version with the floating pill

You need a Claude account and the Claude desktop app. Some features may depend on your plan or your organization's settings. The pill was built for Windows and hasn't been tested on a Mac.

1. Download `index.html` from this repo.
2. In the Claude desktop app, start a chat, attach the file and send:

   > Publish this file as an artifact exactly as it is. Declare these capabilities: `db`, `user`, `sample`, `dictation`, `desktop`, and `ui` with `claims: "all"`.

3. Open the artifact and press **Install**, then open Jot pad from your apps.
4. Press **Turn on** and allow the prompts for the floating window, the shortcut and the tray icon.

This makes your own private copy. It isn't connected to anyone else's notes.

| Action | How |
|---|---|
| Open or hide the pad | <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>J</kbd>, or click the pill |
| Save a note | <kbd>Enter</kbd> (<kbd>Shift</kbd>+<kbd>Enter</kbd> for a new line) |
| Shrink to the pill | <kbd>Esc</kbd>, or click away |
| Move the pill | Hover, then drag the blue **Recent** bar |
| Move a note | Drag it, or focus its handle and press <kbd>↑</kbd> <kbd>↓</kbd> |
| Quit | Right-click the tray icon, then **Exit** |

## Privacy and security

- **Your notes aren't in this repo or in the code.** In a browser they stay in local storage. As an artifact they are saved privately under your Claude account, with a copy on your computer.
- **Notes are sent to Claude** to be sorted or split, only in the artifact version and only after you allow it. This counts toward your Claude usage.
- **No analytics, accounts or API keys.** The only outside request the page itself makes is to Google Fonts. Delete the `fonts.googleapis.com` line to stop it, and your system font is used.
- **Note text is always escaped** before it is shown, so HTML pasted into a note never runs.
- **Full access is optional.** On Windows the app can ask for it. That permission lets an app run programs and change files, so read this before allowing it. Jot pad uses it to run two fixed PowerShell scripts, both readable in `index.html`:
  - `OFFBAR` removes Jot pad's own taskbar button.
  - `VK` presses <kbd>Win</kbd>+<kbd>H</kbd> to start Windows voice typing.

  Neither script is given your notes. Everything else works if you say no.

Found a security problem? Please use **Security > Report a vulnerability** on this repo instead of opening a public issue.

## Changing it

Edit `index.html` and reload. The styles sit next to the parts they style, and the script at the bottom is split into commented parts: storage, organizing, drawing the list, moving notes, writing and dictating, the pill, and the installed app.

## Credits and license

Designed by Khushal Jain and built with Claude. Released under the [MIT License](LICENSE).
