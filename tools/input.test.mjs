import assert from 'node:assert/strict';
import test from 'node:test';
import { PerspectiveCamera } from 'three';
import { Input } from '../src/core/Input.js';

test('cancelling a canvas pointer releases its order without cancelling another pointer', (t) => {
  const dom = new EventTarget();
  const window = new EventTarget();
  globalThis.addEventListener = window.addEventListener.bind(window);
  t.after(() => { delete globalThis.addEventListener; });
  dom.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 });
  const input = new Input({ camera: new PerspectiveCamera() }, dom);
  input.setPickProvider(() => ({ kind: 'ground' }));
  function send(type, pointerId, button) {
    dom.dispatchEvent(Object.assign(new Event(type), { pointerId, button, clientX: 400, clientY: 300 }));
    input.update();
  }

  send('pointerdown', 1, 0);
  assert.ok(input.moveOrder());
  send('pointercancel', 1, -1);
  assert.equal(input.rawDown(0), false);
  assert.equal(input.rawJustPressed('mouse0'), false);
  assert.equal(input.moveOrder(), false);

  input.endFrame();
  send('pointerdown', 1, 0);
  send('pointerdown', 2, 0);
  send('lostpointercapture', 2, -1);
  assert.ok(input.rawDown(0));
  assert.ok(input.moveOrder());
  send('pointerup', 1, 0);
  send('lostpointercapture', 1, -1);
  assert.equal(input.rawDown(0), false);
  assert.ok(input.moveOrder(), 'a tap released normally within a frame still issues its order');
  send('pointerdown', 3, 0);
  send('pointercancel', 3, -1);
  assert.ok(input.moveOrder(), 'a later cancellation in that frame cannot discard the completed tap');
  input.endFrame();
  input.update();
  assert.equal(input.moveOrder(), false);
  send('pointerdown', 3, 0);
  send('lostpointercapture', 3, -1);
  assert.equal(input.moveOrder(), false, 'a capture loss in the next frame discards its own press');
});
