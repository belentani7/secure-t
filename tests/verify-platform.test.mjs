import test from 'node:test';
import assert from 'node:assert/strict';
import { runVerification } from '../scripts/verify-platform.mjs';

for (const platform of ['win32', 'linux']) {
  test('verification runs all stages with scoped Pages base on ' + platform, () => {
    const calls = [];
    const code = runVerification({ platform, env: { PATH: 'example' }, spawn(command, args, options) {
      calls.push({ command, args, options });
      return { status: 0 };
    } });
    assert.equal(code, 0);
    assert.deepEqual(calls.map(c => [c.command, ...c.args]), [
      ['pnpm', 'run', 'audit'], ['pnpm', 'run', 'quality:check'],
      ['pnpm', 'run', 'build'], [platform === 'win32' ? 'python' : 'python3', 'scripts/unify_platform.py'],
    ]);
    assert.deepEqual(calls.map(c => c.options.env.VITE_BASE), [undefined, undefined, '/secure-t/', undefined]);
    assert.deepEqual(calls.map(c => c.options.shell), [platform === 'win32', platform === 'win32', platform === 'win32', false]);
    assert.ok(calls.every(c => c.options.env.PATH === 'example'));
  });
}

test('verification propagates failure and stops before publication', () => {
  let count = 0;
  assert.equal(runVerification({ platform: 'linux', spawn() { return { status: ++count === 2 ? 7 : 0 }; } }), 7);
  assert.equal(count, 2);
});
test('verification treats a terminated process as failure', () => {
  assert.equal(runVerification({ platform: 'linux', spawn() { return { status: null, signal: 'SIGTERM' }; } }), 1);
});
