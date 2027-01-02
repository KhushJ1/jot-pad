import {google,pad,settle,until,equal,ok} from './kit.js';

// Order is never promised, so everything is compared sorted.
const show = v => JSON.stringify(v);
const same = (actual, expected, what) => {
  const a = [...actual].sort(), e = [...expected].sort();
  ok(show(a) === show(e), `${what}\n  expected: ${show(e)}\n  actual:   ${show(a)}`);
};
// Google tasks as "list | title"
const inGoogle = async list => (await google.tasks(list)).map(t => `${t.list} | ${t.title}`);
// Jot pad notes as "section | text"
const inPad = () => pad.notes().map(n => `${n.section} | ${n.text}`);
const state = async () => `\n  pad: ${show(pad.notes())}\n  google: ${show(await google.tasks())}`;
const note = async text => {
  const found = pad.notes().filter(n => n.text === text);
  ok(found.length === 1, `expected exactly one note ${show(text)}, found ${found.length}${await state()}`);
  return found[0];
};
const task = async title => {
  const found = (await google.tasks()).filter(t => t.title === title);
  ok(found.length === 1, `expected exactly one Google task ${show(title)}, found ${found.length}${await state()}`);
  return found[0];
};
const waitFor = async (check, what, ms = 15000) => {
  try { await until(check, what, ms); }
  catch (e) { ok(false, `timed out waiting for: ${what} (${e.message})${await state()}`); }
};
const gone = title => waitFor(async () => !(await google.tasks()).some(t => t.title === title), `"${title}" to leave Google`);
const pause = async ms => {
  const start = Date.now();
  await until(() => Date.now() - start >= ms, 'time to pass', ms + 3000);
};

export default [
  ['lists ticked or unticked quickly, while Google answers slowly, all stay as they were set', async () => {
    for (const n of ['Work', 'Home', 'Gym']) await google.addList(n);
    await pad.connect('My Tasks', []);
    google.slow(500);
    for (const n of ['Work', 'Home', 'Gym']) { await pad.switchList(n, true); await pause(250); }
    await pad.switchList('Gym', false);
    await waitFor(() => pad.sections().includes('Home'), 'the Home section');
    await settle();
    const on = await pad.switches();
    equal([on.Work, on.Home, on.Gym], [true, true, false]);
    same(pad.sections(), ['Ideas', 'Work', 'Home'], 'tabs');
  }],

  ['in a Google list a note is always a to-do; it becomes an idea by moving it to Ideas', async () => {
    await pad.connect();
    await pad.write('Paint the shed', 'To do');
    document.querySelector('#list .tx').click();
    await pause(200);
    ok(document.querySelector('.ed') && !document.querySelector('.ed [data-act=kind]'), 'the To-do and Idea buttons are shown');
    await pad.setSection('Paint the shed', 'Ideas');
    await settle();
    same(await inGoogle(), ['Ideas | Paint the shed'], 'Google tasks');
  }],

  ['by default only Ideas and lists made in Jot pad sync; the other Google lists wait, unticked', async () => {
    await google.addList('Work');
    await google.addTask('Work', 'Call the client');
    await google.addTask('My Tasks', 'Buy printer ink');
    await pad.addSection('Garden');
    await pad.write('Plant the tulips', 'Garden');
    await pad.connect('My Tasks', []);
    await pad.addSection('Books');
    await settle();
    same(await google.lists(), ['My Tasks', 'Work', 'Garden', 'Books'], 'Google lists');
    same(await inGoogle('Garden'), ['Garden | Plant the tulips'], 'the new Google list');
    same(pad.sections(), ['Ideas', 'Garden', 'Books'], 'tabs');
    same(inPad().map(x => x.split(' | ')[1]), ['Plant the tulips'], 'Jot pad notes');
    const on = await pad.switches();
    ok(on.Ideas && on.Garden && on.Books && !on.Work && !on['My Tasks'], `ticks: ${show(on)}`);
    await pad.switchList('Work', true);
    await settle();
    same(inPad(), ['Garden | Plant the tulips', 'Work | Call the client'], 'Jot pad notes after ticking Work');
  }],

  ['there is no To do tab once connected: to-dos sit in lists, under the lists’ own names, also after a rename', async () => {
    ok(pad.sections().includes('To do'), 'To do is needed while not connected');
    await pad.connect();
    await pad.write('Buy milk');
    await settle();
    ok(pad.sections().includes('My Tasks') && !pad.sections().includes('To do'), `tabs: ${show(pad.sections())}`);
    await google.renameList('My Tasks', 'Home');
    await settle();
    ok(pad.sections().includes('Home') && !pad.sections().includes('My Tasks'), `tabs: ${show(pad.sections())}`);
    await pad.disconnect();
    ok(pad.sections().includes('To do'), 'To do should be back after disconnecting');
  }],

  ['an idea jotted on the phone arrives as an idea, and finishing it there can be undone here', async () => {
    await pad.connect();
    await pad.write('What if we kept bees');
    await settle();
    await google.addTask('Ideas', 'A quilt from old shirts');
    await google.complete('What if we kept bees');
    await settle();
    equal((await note('A quilt from old shirts')).section, 'Ideas');
    ok((await note('What if we kept bees')).done, 'should be done here');
    await pad.untick('What if we kept bees');
    await settle();
    ok(!(await task('What if we kept bees')).done, 'should be open in Google again');
  }],

  ['ideas can be switched off: they stay here and Google is left alone', async () => {
    await pad.connect();
    await pad.switchList('Ideas', false);
    await pad.write('What if we kept bees');
    await pad.write('Buy honey');
    await settle();
    same(await google.lists(), ['My Tasks'], 'Google lists');
    same(inPad(), ['Ideas | What if we kept bees', 'To do | Buy honey'], 'Jot pad notes');
    await pad.switchList('Ideas', true);
    await settle();
    same(await inGoogle(), ['Ideas | What if we kept bees', 'My Tasks | Buy honey'], 'Google tasks');
  }],

  ['a busy morning on laptop and phone puts every to-do in the right place once, with ideas in their own list', async () => {
    await google.addList('Work');
    await pad.connect();
    await pad.write('Buy oat milk');
    await pad.write('What if we painted the hallway green');
    await pad.write('Email the invoice to Priya', 'Work');
    await google.addTask('My Tasks', 'Call the dentist');
    await google.addTask('Work', 'Book the meeting room');
    await settle();
    same(await inGoogle(), ['My Tasks | Buy oat milk', 'My Tasks | Call the dentist', 'Work | Email the invoice to Priya', 'Work | Book the meeting room', 'Ideas | What if we painted the hallway green'], 'Google tasks');
    same(inPad(), ['To do | Buy oat milk', 'To do | Call the dentist', 'Ideas | What if we painted the hallway green', 'Work | Email the invoice to Priya', 'Work | Book the meeting room'], 'Jot pad notes');
  }],

  ['ticking on the laptop while the phone re-dates one task and adds another loses none of the changes', async () => {
    await pad.connect();
    await pad.write('Buy stamps');
    await pad.write('Call the plumber');
    await settle();
    await pad.tick('Buy stamps');
    await google.editTask('Call the plumber', { due: '2027-03-15' });
    await google.addTask('My Tasks', 'Water the ferns');
    await settle();
    same(await inGoogle(), ['My Tasks | Buy stamps', 'My Tasks | Call the plumber', 'My Tasks | Water the ferns'], 'Google tasks');
    ok((await task('Buy stamps')).done, `the laptop tick should reach Google${await state()}`);
    equal((await note('Call the plumber')).due, '2027-03-15');
    ok(!(await note('Water the ferns')).done, `the phone task should be open in Jot pad${await state()}`);
    await google.reopen('Buy stamps');
    await settle();
    ok(!(await note('Buy stamps')).done, `unticking on the phone should untick in Jot pad${await state()}`);
  }],

  ['new wording on the laptop and a new date on the phone for the same to-do are both kept', async () => {
    await pad.connect();
    await pad.write('Buy paint');
    await settle();
    await google.outage(true);
    await pad.editText('Buy paint', 'Buy blue paint');
    await google.editTask('Buy paint', { due: '2027-04-02' });
    await google.outage(false);
    await settle();
    same(await inGoogle(), ['My Tasks | Buy blue paint'], 'Google tasks');
    same(inPad(), ['To do | Buy blue paint'], 'Jot pad notes');
    equal((await task('Buy blue paint')).due, '2027-04-02');
    equal((await note('Buy blue paint')).due, '2027-04-02');
  }],

  ['when the same wording is changed on both sides the Jot pad version wins without leaving a copy', async () => {
    await pad.connect();
    await pad.write('Buy a lamp');
    await settle();
    await google.outage(true);
    await pad.editText('Buy a lamp', 'Buy a desk lamp');
    await google.editTask('Buy a lamp', { title: 'Buy a floor lamp' });
    await google.outage(false);
    await settle();
    same(await inGoogle(), ['My Tasks | Buy a desk lamp'], 'Google tasks');
    same(inPad(), ['To do | Buy a desk lamp'], 'Jot pad notes');
  }],

  ['adding, rewording, ticking and deleting during an outage all catch up once Google is back', async () => {
    await pad.connect();
    for (const t of ['Buy rice', 'Buy soap', 'Call Mina', 'Call Theo', 'Buy bulbs']) await pad.write(t);
    await settle();
    await google.outage(true);
    await pad.write('Buy a parcel box');
    await pad.editText('Buy rice', 'Buy brown rice');
    await pad.tick('Call Mina');
    await pad.delete('Buy soap');
    await pause(8500);
    same(inPad(), ['To do | Buy brown rice', 'To do | Call Mina', 'To do | Call Theo', 'To do | Buy bulbs', 'To do | Buy a parcel box'], 'notes should save during the outage');
    await google.outage(false);
    const want = ['My Tasks | Buy brown rice', 'My Tasks | Call Mina', 'My Tasks | Call Theo', 'My Tasks | Buy bulbs', 'My Tasks | Buy a parcel box'].sort();
    await waitFor(async () => show((await inGoogle()).sort()) === show(want), `Google to become ${show(want)}`);
    ok((await task('Call Mina')).done, `the tick should reach Google${await state()}`);
  }],

  ['undoing a delete leaves the to-do on both sides exactly once', async () => {
    await pad.connect();
    await pad.write('Buy candles');
    await pad.write('Call the bank');
    await pad.write('Buy tape');
    await settle();
    await pad.delete('Buy candles');
    await pad.undo();
    await pause(8500);
    await settle();
    same(await inGoogle(), ['My Tasks | Buy candles', 'My Tasks | Call the bank', 'My Tasks | Buy tape'], 'Google tasks');
    same(inPad(), ['To do | Buy candles', 'To do | Call the bank', 'To do | Buy tape'], 'Jot pad notes');
  }],

  ['writing, rewording, dating and ticking in quick succession gives one finished Google task with the latest details', async () => {
    await pad.connect();
    await pad.write('Buy flour');
    await pad.editText('Buy flour', 'Buy rye flour');
    await pad.setDue('Buy rye flour', '2027-05-09');
    await pad.tick('Buy rye flour');
    await settle();
    same(await inGoogle(), ['My Tasks | Buy rye flour'], 'Google tasks');
    const t = await task('Buy rye flour');
    ok(t.done && t.due === '2027-05-09', `expected done and due 2027-05-09, got ${show(t)}`);
  }],

  ['emoji, quotes and HTML-like text travel both ways exactly as typed', async () => {
    await pad.connect();
    const mine = 'Buy 🎂 for "Zoë" & <b>Sam</b> <img src=x onerror=alert(1)>';
    const theirs = 'Call O\'Brien about the <script>x</script> \\ 100% &amp; café ☕';
    await pad.write(mine);
    await google.addTask('My Tasks', theirs);
    await settle();
    same(await inGoogle(), [`My Tasks | ${mine}`, `My Tasks | ${theirs}`], 'Google titles');
    same(inPad(), [`To do | ${mine}`, `To do | ${theirs}`], 'Jot pad texts');
  }],

  ['the lines after the first become Google details, and details edited on the phone come back', async () => {
    await pad.connect();
    await pad.write('Buy party supplies\nballoons "large"\n<cups> 🥤');
    await settle();
    const t = await task('Buy party supplies');
    equal(t.notes, 'balloons "large"\n<cups> 🥤');
    await google.editTask('Buy party supplies', { notes: 'plates\nnapkins' });
    await settle();
    same(inPad(), ['To do | Buy party supplies\nplates\nnapkins'], 'Jot pad notes');
    same(await inGoogle(), ['My Tasks | Buy party supplies'], 'Google tasks');
  }],

  ['a very long to-do is neither cut short nor duplicated, even after reconnecting', async () => {
    await pad.connect();
    const long = 'Buy ' + 'extra sturdy shelving '.repeat(35) + 'brackets';
    await pad.write(long);
    await settle();
    await pad.disconnect();
    await pad.connect();
    await settle();
    same(await inGoogle(), [`My Tasks | ${long}`], 'Google tasks');
    same(inPad(), [`To do | ${long}`], 'Jot pad notes');
  }],

  ['identical to-dos in two different lists stay two separate to-dos through a reconnect', async () => {
    await google.addList('Work');
    await pad.connect();
    await pad.write('Call Sam', 'To do');
    await pad.write('Call Sam', 'Work');
    await settle();
    same(await inGoogle(), ['My Tasks | Call Sam', 'Work | Call Sam'], 'Google before reconnect');
    await pad.disconnect();
    await pad.connect();
    await settle();
    same(await inGoogle(), ['My Tasks | Call Sam', 'Work | Call Sam'], 'Google after reconnect');
    same(inPad(), ['To do | Call Sam', 'Work | Call Sam'], 'Jot pad after reconnect');
  }],

  ['changing one of two similarly named to-dos in similarly named lists leaves the other alone', async () => {
    await google.addList('Home');
    await google.addList('Home projects');
    await google.addTask('Home', 'Buy milk');
    await google.addTask('Home projects', 'Buy milk chocolate');
    await pad.connect();
    await settle();
    await pad.tick('Buy milk');
    await google.editTask('Buy milk chocolate', { due: '2027-02-20' });
    await settle();
    same(await inGoogle(), ['Home | Buy milk', 'Home projects | Buy milk chocolate'], 'Google tasks');
    same(inPad(), ['Home | Buy milk', 'Home projects | Buy milk chocolate'], 'Jot pad notes');
    const a = await note('Buy milk'), b = await note('Buy milk chocolate');
    ok(a.done && a.due === '' && !b.done && b.due === '2027-02-20', `only the intended note should change: ${show([a, b])}`);
  }],

  ['moving a to-do to Ideas moves its Google task there, and moving it back leaves just one', async () => {
    await pad.connect();
    await pad.write('Buy a tent');
    await pad.write('Buy rope');
    await pad.write('Call the campsite');
    await settle();
    await pad.setSection('Buy a tent', 'Ideas');
    await settle();
    same(await inGoogle('Ideas'), ['Ideas | Buy a tent'], 'Google Ideas list');
    equal((await note('Buy a tent')).section, 'Ideas');
    await pad.setSection('Buy a tent', 'To do');
    await settle();
    same(await inGoogle(), ['My Tasks | Buy a tent', 'My Tasks | Buy rope', 'My Tasks | Call the campsite'], 'Google tasks');
    same(inPad(), ['To do | Buy a tent', 'To do | Buy rope', 'To do | Call the campsite'], 'Jot pad notes');
  }],

  ['idea wording typed in a Google list section is a task there, and a section of your own works the same', async () => {
    await google.addList('Garden');
    await pad.connect();
    await pad.addSection('Someday');
    await pad.write('What if we planted a pear tree', 'Garden');
    await pad.write('What if we moved to the coast', 'Someday');
    await pad.write('Buy a suitcase', 'Someday');
    await settle();
    same(await inGoogle(), ['Garden | What if we planted a pear tree', 'Someday | Buy a suitcase', 'Someday | What if we moved to the coast'], 'Google tasks');
    equal((await note('What if we planted a pear tree')).kind, 'todo');
    equal((await note('What if we moved to the coast')).kind, 'todo');
    equal((await note('Buy a suitcase')).section, 'Someday');
  }],

  ['moving a to-do on the laptop and renaming its list on the phone carries over without duplicates', async () => {
    await google.addList('Work');
    await pad.connect();
    await pad.write('Call the accountant');
    await settle();
    await pad.setSection('Call the accountant', 'Work');
    await settle();
    same(await inGoogle(), ['Work | Call the accountant'], 'after moving');
    await google.renameList('Work', 'Office 🏢');
    await settle();
    same(inPad(), ['Office 🏢 | Call the accountant'], 'Jot pad after renaming');
    ok(!pad.sections().includes('Work'), `old section name should be gone: ${show(pad.sections())}`);
    same(await inGoogle(), ['Office 🏢 | Call the accountant'], 'Google after renaming');
  }],

  ['renaming a section renames the Google list, and a move made on the phone shows up on the laptop', async () => {
    await google.addList('Errands');
    await google.addList('Weekend');
    await google.addTask('Errands', 'Buy batteries');
    await pad.connect();
    await pad.renameSection('Errands', 'Town trips');
    await settle();
    same(await google.lists(), ['My Tasks', 'Town trips', 'Weekend'], 'Google list names');
    await google.moveTask('Buy batteries', 'Weekend');
    await settle();
    same(inPad(), ['Weekend | Buy batteries'], 'Jot pad notes');
    same(await inGoogle(), ['Weekend | Buy batteries'], 'Google tasks');
  }],

  ['trying to move a repeating task leaves it in its Google list and does not stop other syncing', async () => {
    await google.addList('Chores');
    await google.addList('Work');
    await google.addTask('Chores', 'Take out the bins', { repeating: true });
    await pad.connect();
    await pad.setSection('Take out the bins', 'Work');
    await pad.write('Buy sponges');
    await google.addTask('Work', 'Call the supplier');
    await settle();
    same(await inGoogle(), ['Chores | Take out the bins', 'My Tasks | Buy sponges', 'Work | Call the supplier'], 'Google tasks');
    await note('Take out the bins');
    await note('Call the supplier');
  }],

  ['old finished Google tasks stay out, and clearing finished notes leaves them completed in Google', async () => {
    await google.addTask('My Tasks', 'Buy a calendar');
    await google.complete('Buy a calendar');
    await pad.connect();
    same(inPad(), [], 'finished Google tasks should not be brought in');
    await pad.write('Buy envelopes');
    await pad.write('Call the florist');
    await settle();
    await pad.tick('Buy envelopes');
    await pad.clearDone();
    await pause(8500);
    await settle();
    same(inPad(), ['To do | Call the florist'], 'Jot pad notes');
    same(await inGoogle(), ['My Tasks | Buy a calendar', 'My Tasks | Buy envelopes', 'My Tasks | Call the florist'], 'Google tasks');
    ok((await task('Buy envelopes')).done, `cleared task should be completed in Google${await state()}`);
  }],

  ['a switched-off list is left alone on both sides and catches up without duplicates when switched on', async () => {
    await google.addList('Trip');
    await google.addTask('Trip', 'Book the ferry');
    await google.addTask('Trip', 'Buy sunscreen');
    await pad.connect();
    await pad.switchList('Trip', false);
    await google.addTask('Trip', 'Call the hostel');
    await google.deleteTask('Book the ferry');
    await settle();
    same(await inGoogle('Trip'), ['Trip | Buy sunscreen', 'Trip | Call the hostel'], 'Google while off');
    same(inPad(), [], 'Jot pad while off');
    ok(!pad.sections().includes('Trip'), 'the section should be hidden');
    await pad.switchList('Trip', true);
    await settle();
    const all = ['Buy sunscreen', 'Call the hostel'].map(t => `Trip | ${t}`);
    same(await inGoogle(), all, 'Google after switching on');
    same(inPad(), all, 'Jot pad after switching on');
  }],

  ['a switched-off list stays off and untouched after disconnecting and connecting again', async () => {
    await google.addList('Private');
    await google.addTask('Private', 'Buy a surprise gift');
    await pad.connect();
    await pad.switchList('Private', false);
    await pad.disconnect();
    await pad.connect();
    equal((await pad.switches())['Private'], false);
    same(inPad(), [], 'Jot pad after reconnecting');
    await pad.write('Buy wrapping paper');
    await settle();
    same(await inGoogle(), ['Private | Buy a surprise gift', 'My Tasks | Buy wrapping paper'], 'Google tasks');
    ok(!(await task('Buy a surprise gift')).done, `the off list must not be changed${await state()}`);
  }],

  ['changes made on both sides while disconnected are merged on reconnect with nothing doubled', async () => {
    await pad.connect();
    await pad.write('Buy nails');
    await settle();
    await pad.disconnect();
    same(await inGoogle(), ['My Tasks | Buy nails'], 'disconnecting should delete nothing in Google');
    same(inPad(), ['To do | Buy nails'], 'disconnecting should delete nothing in Jot pad');
    await pad.write('Buy screws');
    await pad.write('Call the roofer');
    await google.addTask('My Tasks', 'Call the roofer');
    await google.addTask('My Tasks', 'Buy glue');
    await pad.connect();
    await settle();
    const names = ['Buy nails', 'Buy screws', 'Call the roofer', 'Buy glue'];
    same(await inGoogle(), names.map(t => `My Tasks | ${t}`), 'Google tasks');
    same(inPad(), names.map(t => `To do | ${t}`), 'Jot pad notes');
  }],

  ['a first connect joins same-named sections and does not double matching to-dos', async () => {
    await google.addList('Work');
    await google.addTask('Work', 'Call the client');
    await google.addTask('My Tasks', 'Buy printer ink');
    await pad.addSection('Work');
    await pad.write('Call the client', 'Work');
    await pad.write('Buy coffee');
    await pad.connect();
    await settle();
    same(await inGoogle(), ['Work | Call the client', 'My Tasks | Buy printer ink', 'My Tasks | Buy coffee'], 'Google tasks');
    same(inPad(), ['Work | Call the client', 'To do | Buy printer ink', 'To do | Buy coffee'], 'Jot pad notes');
    equal(pad.sections().filter(s => s === 'Work').length, 1);
  }],

  ['hiding a list puts it and its to-dos out of sight, deletes nothing in Google, and Undo brings it back', async () => {
    await google.addList('Club');
    await google.addTask('Club', 'Book the hall');
    await pad.connect();
    await pad.write('Buy trophies', 'Club');
    await settle();
    await pad.hideSection('Club');
    await google.addTask('Club', 'Call the referee');
    await settle();
    ok(!pad.sections().includes('Club'), `still shown: ${show(pad.sections())}`);
    same(inPad(), [], 'Jot pad notes');
    same(await inGoogle(), ['Club | Book the hall', 'Club | Buy trophies', 'Club | Call the referee'], 'Google tasks');
    await pad.undo();
    await settle();
    same(inPad(), ['Club | Book the hall', 'Club | Buy trophies', 'Club | Call the referee'], 'Jot pad notes after Undo');
  }],

  ['deleting a list on the phone keeps its to-dos in Jot pad, once each, and other syncing carries on', async () => {
    await google.addList('Move house');
    await google.addTask('Move house', 'Book the van');
    await google.addTask('Move house', 'Buy boxes');
    await pad.connect();
    await google.deleteList('Move house');
    await settle();
    await pad.write('Call the landlord');
    await settle();
    same(pad.notes().map(n => n.text), ['Book the van', 'Buy boxes', 'Call the landlord'], 'Jot pad note texts');
    await task('Call the landlord');
    const titles = (await google.tasks()).map(t => t.title);
    ok(new Set(titles).size === titles.length, `no task should be duplicated: ${show(titles)}`);
  }],
];
