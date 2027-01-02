These are the promises Jot pad makes, and the controls for testing them. The tests in `promises.js` were written from this page alone, without seeing the code. To run them: `node tests/browser/server.js`, then open http://localhost:4817/bb.

# Jot pad: what it is
A quick notepad and to-do list in a small window on your laptop. You type whatever is on your mind and press Save.
- Every note is either a **to-do** or an **idea**. Jot pad guesses from the wording ("Buy milk", "Call mom" are to-dos; "What if we painted it" is an idea). To-dos show under "To do" (once connected, in one of the lists instead), ideas under "Ideas", unless the note is in a section of your own, such as "Work".
- It spots dates in what you type ("tomorrow", "jan 5") and sets the due date. The words stay in the text.
- You can edit, tick, untick, delete and move notes, clear finished ones, and Undo right after (about 7 seconds).

# Google Tasks sync: what the user was promised
- You connect once. There is no main list: **every section is a Google list**. By default only "Ideas" and sections made in Jot pad sync (each gets a Google list made for it, or joins one with its name). Your other Google lists come in, with their open tasks, when you tick them in **Choose lists**.
- A to-do with no list shows under "Unsorted" and does not sync until it has one. Claude files new ones in the closest list; with a single list they all go there. Without Claude, as in these tests, you file them yourself.
- To-dos sync **both ways, by themselves**: adding, text edits, due dates, ticking, unticking, deleting. No button press needed.
- **Ideas sync with a Google list called "Ideas"**, made when there is a first idea, or joined if it exists. Ideas in your own sections go there too. Turning a to-do into an idea, or back, moves its Google task. "Ideas" can be switched off: ideas then stay in Jot pad, visible, and Google is left alone. If the list is deleted in Google, the ideas stay here and Ideas is switched off.
- Anything typed inside a Google list's section is a to-do in that list, whatever the wording.
- Moving a to-do between lists, and renaming a list, carries over both ways. Repeating Google tasks cannot be moved between lists; they stay in their Google list, and must not break syncing of anything else.
- If the same thing was changed on both sides, Jot pad's version wins. Changes to different things (say text here, date there) are both kept.
- Tasks already finished in Google are not brought in. Clearing finished notes in Jot pad leaves them completed in Google.
- An existing section with the same name as a Google list is joined to it. The same to-do already on both sides in the same list is matched, not duplicated.
- A synced section has **Hide** instead of Delete: the same as unticking it. Deleting a list in Google keeps its section and to-dos in Jot pad, unticked.
- If most to-dos vanish from Jot pad at once, it asks before deleting them in Google.
- If Google is unreachable, notes still save, and everything catches up later.
- **Choose lists**: each list or section can be switched off. Off means nothing is copied, changed or deleted on either side. On again: both sides catch up without duplicates; something deleted on one side meanwhile comes back. A Google list that is off is hidden from Jot pad altogether (section, to-dos, counts, search) and returns when switched on; tasks deleted in Google meanwhile stay deleted. A list that was made from Jot pad stays visible when off, unless it was hidden with Hide. The choices survive disconnecting.
- Disconnecting deletes nothing on either side. Connecting again makes no duplicates.
- Task notes in Google (the details field) are the lines after the first line of a Jot pad note.

# Writing tests
Each test starts with an empty Jot pad, not connected, and a pretend Google with one empty list, "My Tasks". Tests run in a real browser. `promises.js` exports an array of `[name, async function]`.

```js
import {google,pad,settle,until,equal,ok} from './kit.js';
export default [
  ['a new to-do reaches Google', async () => {
    await pad.connect();
    await pad.write('Buy milk');
    await settle();
    equal((await google.tasks('My Tasks')).map(t => t.title), ['Buy milk']);
  }],
];
```
All controls are async except `pad.notes()`, `pad.sections()` and `pad.message()`. The controls call the section of the list given to `connect` 'To do', and put to-dos written under 'All' there; only `pad.sections()` gives the shown names. Dates are 'YYYY-MM-DD', '' for none. Notes and tasks are named by their exact full text, so use unique ones.
- `settle()` waits long enough for changes to go both ways. `until(fn, 'what', ms=9000)` waits for a condition. `equal(a, b)` compares by JSON, order included. `ok(condition, message)`.
- **pad**: `connect(main='My Tasks', tick)` (ticks every Google list, or only those named in `tick`), `disconnect()`, `write(text, section='All')`, `notes()` → `[{text, section, kind:'todo'|'idea', due, done}]`, `sections()` → tab names incl. 'To do' and 'Ideas', `tick(text)`, `untick(text)`, `editText(text, new)`, `setDue(text, date)`, `setSection(text, section)`, `delete(text)`, `clearDone()`, `undo()`, `message()` (text of the pop-up), `addSection(name)`, `renameSection(a, b)`, `hideSection(name)`, `deleteSection(name)`, `switches()` → `{name: bool}`, `switchList(name, on)`, `status()` (what the sync panel says).
- **google** (acts like the person using Google Tasks on a phone): `lists()`, `addList(title)`, `renameList(a, b)`, `deleteList(title)`, `tasks(list?)` → `[{title, notes, due, done, list}]` (deleted ones left out, all lists if no name), `addTask(list, title, {due, notes, repeating})`, `editTask(title, {title, due, notes})`, `complete(title)`, `reopen(title)`, `deleteTask(title)`, `moveTask(title, list)`, `outage(true|false)`.

A deletion in Jot pad reaches Google only after the Undo time, so use `until` for it. Keep each test under about 25 seconds (a `settle` is 3.5 s, `connect` about 6 s).
