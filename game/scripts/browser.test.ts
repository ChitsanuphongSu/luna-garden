import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {test} from 'node:test';
import {promisify} from 'node:util';
import {createServer} from 'vite';
import {starter} from '../src/game/avatar';
import {createNewGameState} from '../src/game/engine';
import {serialize} from '../src/game/storage';

test('Chrome garden smoke: overlays, damaged export and two tabs', async t => {
  const python = process.platform === 'win32' ? 'python' : 'python3';
  const server = await createServer({server: {host: '127.0.0.1', port: 0, open: false, hmr: false}, logLevel: 'error'});
  try {
    await server.listen();
    const state = createNewGameState();
    state.avatar = starter;
    state.journal.off = true;
    state.lesson.status = 'skipped';
    const result = promisify(execFile)(python, ['-X', 'utf8', 'scripts/browser_smoke.py', server.resolvedUrls!.local[0]],
      {timeout: 90000});
    result.child.stdin!.on('error', () => { /* An unavailable Python exits before reading. */ });
    result.child.stdin!.end(serialize(state));
    const {stdout} = await result;
    assert.match(stdout, /Garden smoke passed/);
  } catch (error) {
    const {code, stdout} = error as {code?: number | string; stdout?: string};
    if (code === 'ENOENT' || code === 77) {
      t.skip(stdout?.trim() || 'Python unavailable for browser smoke');
      return;
    }
    throw error;
  } finally {
    await server.close();
  }
});
