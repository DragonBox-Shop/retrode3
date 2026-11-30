/* Stable result text nodes survive polling, but real changes still render. */
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const source = fs.readFileSync(path.join(__dirname, "..", "web", "assets", "app.js"), "utf8");
function element(tag) {
  let value = "", children = [];
  return {
    tag, hidden: false, writes: 0,
    get children() { return children; },
    get firstChild() { return children[0]; },
    get textContent() { return value; },
    set textContent(v) { value = v; children = []; ++this.writes; },
    set innerHTML(v) { assert.strictEqual(v, ""); children = []; ++this.writes; },
    appendChild(n) { children.push(n); },
    removeChild(n) { children.splice(children.indexOf(n), 1); }
  };
}
const els = {};
["slot-read-result", "rom-result-empty", "game-info", "filename"].forEach(id => els[id] = element("div"));
const result = {system: "nes", title: "Test", filename: "Test.nes",
  crc32: "12345678", size_bytes: 49168, verification: {status: "verified"}};
const slot = {id: "nes", status: "occupied", read_result: result};
const ctx = { $: id => els[id], document: {createElement: element},
  selectedReader: "nes", selectedSlotId: () => "nes", slotData: {slots: [slot]},
  busyJob: () => ctx.running, jobSlot: j => j.slot, running: null,
  t: key => ctx.language + ":" + key, language: "en", humanSize: String,
  renderGenericOptions: () => {}, autoDetection: () => null, detectedBySlot: {} };
vm.createContext(ctx);
[["  function text(", "  function button("],
 ["  function renderSelectedProbe(", "  function voltageLabel("],
 ["  function renderProbe(", "  function flashReader("]].forEach(([a,b]) => {
  const start = source.indexOf(a), end = source.indexOf(b,start);
  assert(start >= 0 && end > start);
  vm.runInContext(source.slice(start,end),ctx);
});
const box = els["slot-read-result"];
ctx.renderReadResult();
const crc = box.children.find(n => n.children[1] && n.children[1].textContent === "12345678").children[1];
const count = box.writes;
slot.read_result = JSON.parse(JSON.stringify(result));
ctx.renderReadResult();
assert.strictEqual(box.writes, count);
assert(box.children.some(n => n.children[1] === crc), "CRC text node must survive identical polling");
assert.strictEqual(els["rom-result-empty"].writes, 1, "unchanged plain text must not be assigned");
slot.read_result.crc32 = "87654321";
ctx.renderReadResult();
assert(box.children.some(n => n.children[1] && n.children[1].textContent === "87654321"));
ctx.language = "de";
ctx.renderReadResult();
assert(box.children.some(n => n.children[0] && n.children[0].textContent === "de:read_crc32"));
ctx.running = {command:"read_rom",slot:"nes"};
ctx.renderReadResult();
assert(box.hidden && box.children.length === 0);
ctx.running = null;
ctx.renderReadResult();
assert(!box.hidden);
slot.status = "empty";
ctx.renderReadResult();
assert(box.hidden && box.children.length === 0);
slot.status = "occupied";
const game = els["game-info"], data = {title:"Test",mapping:"3",size_bytes:49152};
ctx.renderProbe(data,false);
const title = game.children[0];
ctx.renderProbe(JSON.parse(JSON.stringify(data)),false);
assert.strictEqual(game.children[0],title);
ctx.renderSelectedProbe();
assert.strictEqual(game.children[0].className,"muted");
const empty = game.children[0];
ctx.renderSelectedProbe();
assert.strictEqual(game.children[0],empty);
ctx.renderProbe(data,false);
assert.strictEqual(game.children[0].className,"keyval");
console.log("stable copyable result/probe nodes and actual state transitions passed");
