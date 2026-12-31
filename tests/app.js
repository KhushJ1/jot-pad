// Reads the parts under test straight out of index.html, so the tests always run the code that ships.
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8').replace(/\r\n/g, '\n');
const cut = (re, what) => { const m = html.match(re); if (!m) throw Error('index.html has no ' + what); return m };
module.exports = {
  html,
  helper: cut(/const HELPER = String\.raw`([\s\S]*?)`;/, 'HELPER')[1],
  core: cut(/\/\* SYNC-CORE[\s\S]*?\/\* \/SYNC-CORE \*\//, 'SYNC-CORE')[0],
};
