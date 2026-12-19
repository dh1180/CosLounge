import test from "node:test";
import assert from "node:assert/strict";
import { imageCrop, cropDrag } from "../src/lib/image-crop.ts";
import { initialSlides, posterQueue, updateSlides } from "../src/lib/poster-queue.ts";
import { openModal, wrapModalFocus } from "../src/lib/modal-focus.ts";

const approx = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`);

test("320, 375, 430 and desktop widths show the same source grid as the saved crop", () => {
  const image = { w: 2400, h: 1800 };
  for (const aspect of [4 / 3, 1, 16 / 5, 3 / 4]) {
    for (const screen of [320, 375, 430, 1280]) {
      const width = Math.min(screen - 90, 360, aspect * 320);
      const height = width / aspect;
      const centered = imageCrop(image, aspect, 2, { x: 0, y: 0 });
      const pan = cropDrag(centered, { width, height }, { x: width * .2, y: -height * .1 });
      const crop = imageCrop(image, aspect, 2, pan);
      const preview = crop.preview;
      const pixels = (value, size) => parseFloat(value) * size / 100;
      for (const fraction of [0, .25, .5, .75, 1]) {
        const x = (width * fraction - pixels(preview.left, width)) / pixels(preview.width, width) * image.w;
        const y = (height * fraction - pixels(preview.top, height)) / pixels(preview.height, height) * image.h;
        approx(x, crop.x + fraction * crop.w);
        approx(y, crop.y + fraction * crop.h);
      }
      approx(crop.x, centered.x - centered.w * .2);
      approx(crop.y, centered.y + centered.h * .1);
    }
  }
});

test("panning past edges stays inside the picture and an original panorama is not trimmed", () => {
  const image = { w: 3900, h: 450 };
  const full = imageCrop(image, image.w / image.h, 1, { x: 100, y: -80 });
  approx(full.w, image.w);
  approx(full.h, image.h);
  const crop = imageCrop(image, 1, 3, { x: -10000, y: 10000 });
  approx(crop.x + crop.w, image.w);
  approx(crop.y, 0);
});

test("only the first two posters start eagerly and rapid navigation waits for the last request", () => {
  const lineup = ["A", "B", "C", "D", "E", "F"];
  let state = initialSlides;
  const move = action => { state = updateSlides(state, lineup, action); };
  assert.deepEqual(posterQueue(state, lineup, false), [
    { art: "A", priority: "high" }, { art: "B", priority: "auto" },
  ]);
  move({ settled: "A" });
  move({ step: 1 });
  move({ step: 1 });
  assert.equal(posterQueue(state, lineup, false).find(item => item.art === "C").priority, "high");
  move({ settled: "B" });
  assert.equal(state.position, 0);
  move({ settled: "C" });
  assert.equal(state.position, 2);
  move({ step: -1 });
  assert.equal(state.position, 1);
  assert.equal(posterQueue(state, lineup, true).length, lineup.length);
  assert.equal(posterQueue(state, lineup, true).filter(item => item.priority === "high").length, 1);
});

test("previous wraps to an unmounted poster, duplicate artwork is fetched once", () => {
  const lineup = ["A", "B", "B", "C"];
  const pending = updateSlides(initialSlides, lineup, { step: -1 });
  assert.deepEqual(posterQueue(pending, lineup, false).map(item => item.art), ["A", "B", "C"]);
  assert.equal(updateSlides(pending, lineup, { settled: "C" }).position, 3);
});

test("a dialog wraps Tab and Shift+Tab and restores the opener on dismissal", () => {
  const doc = { activeElement: null };
  const dialog = {
    ownerDocument: doc,
    showModal() { this.open = true; first.focus(); },
    close() { this.open = false; doc.activeElement = null; },
    querySelectorAll() { return [first, last, hidden, disabled]; },
  };
  const button = () => ({
    tabIndex: 0, isConnected: true,
    focus() { doc.activeElement = this; },
    matches() { return this === disabled; },
    closest() { return dialog; },
    getClientRects() { return this === hidden ? [] : [{}]; },
  });
  const opener = button(), first = button(), last = button(), hidden = button(), disabled = button();
  opener.focus();
  const close = openModal(dialog);
  assert.ok(dialog.open);
  assert.equal(doc.activeElement, first);
  assert.equal(wrapModalFocus(dialog, false), false);
  assert.equal(wrapModalFocus(dialog, true), true);
  assert.equal(doc.activeElement, last);
  assert.equal(wrapModalFocus(dialog, false), true);
  assert.equal(doc.activeElement, first);
  close();
  assert.equal(dialog.open, false);
  assert.equal(doc.activeElement, opener);
});
