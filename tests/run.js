// node tests/run.js: every command-line test, side by side, against a pretend Google
const { spawn } = require('child_process'), path = require('path');
Promise.all(['sync', 'edge-cases', 'lists'].map(n => new Promise(done => {
  let out = ''; const p = spawn(process.execPath, [path.join(__dirname, n + '.js')]);
  p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
  p.on('exit', c => { console.log(`== ${n}: ${c ? 'FAILED' : 'passed'}\n${out}`); done(c) });
}))).then(codes => { process.exitCode = codes.some(Boolean) ? 1 : 0 });
