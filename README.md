# Jot pad

A quick notepad and to-do list in one. Type, dictate or paste whatever is on your mind, and it gets saved and filed under **To do**, **Ideas** or a section you made.

The whole app is one HTML file with no dependencies and no build step. It works in any modern browser. Run as a [Claude](https://claude.ai) artifact and installed from the Claude desktop app, it also stays out of sight until you press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>J</kbd>, and can sync with **Google Tasks**, if you want it to.

<p>
  <img src="docs/pad.png" width="320" alt="Jot pad with notes under To do, Ideas and a Garden section">
</p>

## Features

- **Quick capture:** press Enter to save. Each note becomes a to-do or an idea, and due dates like "tomorrow" or "Jan 5" are picked up.
- **Split up:** turns a block of text into separate to-dos and ideas.
- **Sections:** make your own, and drag notes up, down and between them.
- **Out of sight (installed app):** nothing on screen until you press <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>J</kbd>. Press it again, press <kbd>Esc</kbd> or click away to hide it.
- **Google Tasks (optional, installed app):** to-dos and ideas sync both ways, and each Google list is a section.
- **Undo** for changes, plus search, and light and dark themes.

## Which version do you want?

| | In a browser | As a Claude artifact |
|---|---|---|
| Notes, to-dos, sections, dragging | Yes | Yes |
| Saving | Only in that browser | Your Claude account |
| Sorting and Split up | Basic, by keywords and lines | Done by Claude |
| Dictation | Your computer's own | Claude's in the Claude app, <kbd>Win</kbd>+<kbd>H</kbd> once installed |
| Hidden until you press the shortcut | No | Yes, once installed |
| Google Tasks sync | No | Optional, once installed on Windows |

**Google Tasks is never required.** Jot pad works fully without it, and nothing goes to Google Tasks until you connect it yourself.

- [Use it in a browser](#use-it-in-a-browser): the quickest start
- [Install the app, without Google Tasks](#install-the-app-without-google-tasks)
- [Add Google Tasks](#add-google-tasks-optional): do the step above first, then this

## Use it in a browser

1. Press **Code > Download ZIP** above and unzip it.
2. Open `index.html`.

Notes stay in that browser on that computer. Clearing the browser's site data deletes them.

## Install the app, without Google Tasks

You need a Claude account and the Claude desktop app. Some features may depend on your plan or your organization's settings. The installed app was built for Windows and hasn't been tested on a Mac.

1. Download `index.html` from this repo.
2. In the Claude desktop app, start a chat, attach the file and send:

   > Publish this file as an artifact exactly as it is. Declare these capabilities: `db`, `user`, `sample`, `dictation`, `desktop`, and `ui` with `claims: "all"`.

3. Open the artifact and press **Install**, then open Jot pad from your apps.
4. Press **Allow all**. It asks for full access, which covers the floating window, the shortcut, the tray icon and hiding the taskbar button. If you say no, it asks for the floating window, shortcut and tray icon only, and those still work. [What full access is used for](#privacy-and-security)

That's all. To keep using Jot pad without Google Tasks, ignore the circular arrows button at the top. You can connect later at any time. Claude asks for permission again after each new version of your artifact.

This makes your own private copy. It isn't connected to anyone else's notes.

| Action | How |
|---|---|
| Open or hide the pad | <kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>J</kbd>, or click the tray icon |
| Save a note | <kbd>Enter</kbd> (<kbd>Shift</kbd>+<kbd>Enter</kbd> for a new line) |
| Hide the pad | <kbd>Esc</kbd>, or click away. The pin button keeps it open |
| Move a note | Drag it, or focus its handle and press <kbd>↑</kbd> <kbd>↓</kbd> |
| Quit | Right-click the tray icon, then **Exit** |

If another app already uses the shortcut, Jot pad stays on screen as a small pill instead. Click it to open the pad.

## Add Google Tasks (optional)

You need the installed app from the section above, Windows, and [Node.js](https://nodejs.org) 18.2 or newer in its usual place (`C:\Program Files\nodejs`). Google also needs you to make your own free "client", a small file that lets your copy of Jot pad ask for access. You do this once.

### 1. Set up Google

Use the Google account that has your tasks.

1. [Create a project](https://console.cloud.google.com/projectcreate) with any name, and keep it selected.
2. Open the [Google Tasks API](https://console.cloud.google.com/apis/library/tasks.googleapis.com) and press **Enable**.
3. Open [Google Auth Platform](https://console.cloud.google.com/auth/overview), press **Get started**, and enter an app name and your email. Then choose who can use it:
   - **Personal Gmail:** choose **External**. Afterwards, open **Audience** and press **Publish app**, or Google signs you out every 7 days.
   - **Work or school account:** choose **Internal**, if your organization allows it. There is nothing to publish, but only accounts in that organization can sign in.
4. Open **Clients**, press **Create client**, choose **Desktop app**, and press **Create**.
5. Press **Download JSON** straight away, because Google doesn't show the secret again. Keep the file private, and never add it to a repo.

### 2. Connect Jot pad

1. Press the **circular arrows** button at the top, then **Connect**. Allow full access if it asks.
2. Press **Choose file** and pick the JSON file.
3. Press **Sign in** and approve access in your browser. With External, Google warns that the app isn't verified. It is your own app, so press **Advanced** and continue.
4. Tick the Google lists you want in Jot pad, then press **Done**. They start unticked. For a careful first try, tick none.

If sign-in fails at first, wait a little and try again. Google says new settings can take from 5 minutes to a few hours. Once syncing works, you can delete the downloaded file, since Jot pad keeps its own copy.

### How the sync behaves

- **It runs by itself** while Jot pad is open. Your changes go out in a few seconds, and Google's come in about every 15 seconds, or every minute or so while it is hidden.
- **Every section is a Google list.** Sections you make in Jot pad get a Google list of their own. Your other Google lists come in when you tick them.
- **There is no To do section** while connected. Claude files each new to-do in the closest list. If there is no list yet, it waits under **Unsorted** and stays out of Google.
- **Ideas sync too**, with a Google list called **Ideas**. Jot pad makes it when you have a first idea, or uses yours if you already have one. Google shows them as ordinary tasks. The ideas you already have are sent when you connect. To stop, untick **Ideas** in **Choose lists**. You can then delete the Ideas list in Google, and your ideas stay in Jot pad.
- **Choose lists** (circular arrows button) turns lists on and off. An unticked list is hidden from Jot pad, and nothing is deleted. Ideas and lists made in Jot pad stay visible and just stop syncing.
- **If both sides changed the same thing**, Jot pad's version wins.
- **Turning a to-do into an idea**, or back, moves its Google task to the other list. Clearing finished to-dos leaves them completed in Google.
- **Hide** on a section does the same as unticking it. To delete a list for good, delete it in Google Tasks. Its to-dos stay in Jot pad until you delete them there too.
- **One computer at a time.** Connecting on another computer moves the sync there.
- **Repeating tasks** can't be moved between lists. That is a Google limit.

### Stop using Google Tasks

Press the circular arrows button, then **Disconnect**. Your notes and tasks stay where they are, and Jot pad carries on without Google. To remove every trace, also delete the `.jotpad` folder in your user folder, and delete the project you made in Google Cloud.

## Privacy and security

- **Your notes aren't in this repo or in the code.** In a browser they stay in local storage. As an artifact they are saved privately under your Claude account, with a copy on your computer.
- **Notes are sent to Claude** to be sorted or split, only in the artifact version and only after you allow it. This counts toward your Claude usage.
- **No analytics.** Without Google Tasks there are no API keys either, and the only outside request the page itself makes is to Google Fonts. Delete the `fonts.googleapis.com` line to stop it, and your system font is used.
- **Note text is always escaped** before it is shown, so HTML pasted into a note never runs.
- **Full access is optional.** On Windows the app can ask for it. That permission lets an app run programs and change files, so read this before allowing it. Jot pad uses it to run three fixed scripts, all readable in `index.html`:
  - `OFFBAR` removes Jot pad's own taskbar button.
  - `VK` presses <kbd>Win</kbd>+<kbd>H</kbd> to start Windows voice typing.
  - `HELPER` talks to Google Tasks through Node.js. It runs only if you connect, or open the sync panel with full access allowed, and contacts Google only once you sign in.

  The first two are never given your notes. `HELPER` is given the to-dos and ideas it syncs. Everything except these three works if you say no.
- **Your Google sign-in stays on your computer**, in `.jotpad\google.json` in your user folder. It is **not encrypted**, so anyone who can use your Windows account could read it. It is never saved in the artifact or its database. Jot pad asks Google for access to Tasks only, not mail, calendar or files.

Found a security problem? Please use **Security > Report a vulnerability** on this repo instead of opening a public issue.

## Changing it

Edit `index.html` and reload. The styles sit next to the parts they style, and the script at the bottom is split into commented parts: storage, organizing, drawing the list, moving notes, writing and dictating, hiding and showing, Google Tasks, and the installed app.

The sync has tests that run against a pretend Google, so they never touch a real account. With Node.js installed, run `node tests/run.js`. For the tests that click through the real page, run `node tests/browser/server.js` and open http://localhost:4817/bb.

## Credits and license

Designed by Khushal Jain and built with Claude. Released under the [MIT License](LICENSE).
