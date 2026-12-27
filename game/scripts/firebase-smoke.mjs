import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const dist = new URL('../dist/', import.meta.url);
const manifest = JSON.parse(await readFile(new URL('.vite/manifest.json', dist), 'utf8'));
const entry = manifest['src/game/firebase.ts'];
assert.ok(entry?.isDynamicEntry, 'Expected a lazy Firebase adapter');

// Import the adapter first, just as the game does. Preloading the SDK can hide cycles.
const {connect} = await import(new URL(entry.file, dist));
const config = {apiKey: 'test', projectId: 'demo-luna', appId: 'test'};
for (const appId of [config.appId, 'second-call']) {
  const cloud = connect({...config, appId});
  assert.equal(typeof cloud.observe, 'function');
  assert.equal(typeof cloud.adapter('smoke').read, 'function');
}
console.log('Production Firebase connect smoke passed');
