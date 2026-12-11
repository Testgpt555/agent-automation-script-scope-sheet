"use strict";

var assert = require("assert");
var Logic = require("../assets/logic.js");

var checks = 0;
function check(fn) {
  fn();
  checks++;
}

check(function () {
  assert.strictEqual(typeof Logic.buildScopeSheet, "function");
});

check(function () {
  var v = Logic.validate({ inputs: [], transforms: [], outputs: [] });
  assert.strictEqual(v.ok, false);
  assert.strictEqual(v.errors.length, 3);
});

check(function () {
  var v = Logic.validate({ inputs: ["csv"], transforms: ["merge"], outputs: ["spreadsheet"] });
  assert.strictEqual(v.ok, true);
  assert.deepStrictEqual(v.errors, []);
});

check(function () {
  var v = Logic.validate({ inputs: ["bogus"], transforms: ["merge"], outputs: ["csv"] });
  assert.strictEqual(v.ok, false);
});

check(function () {
  var n = Logic.normalizeInput({ inputs: ["csv", "csv", "nope"], transforms: ["merge"], outputs: ["csv"], frequency: "weekly", volume: "large" });
  assert.deepStrictEqual(n.inputs, ["csv"]);
  assert.strictEqual(n.frequency, "weekly");
  assert.strictEqual(n.volume, "large");
});

check(function () {
  var n = Logic.normalizeInput({ frequency: "never", volume: "huge" });
  assert.strictEqual(n.frequency, "once");
  assert.strictEqual(n.volume, "small");
});

check(function () {
  var reqs = Logic.buildRequirements({ inputs: ["csv"], transforms: ["merge"], outputs: ["spreadsheet"] });
  assert.ok(reqs.length >= 4);
  assert.strictEqual(reqs[0].number, 1);
  assert.strictEqual(reqs[1].number, 2);
  assert.ok(reqs[0].text.indexOf("CSV files") !== -1);
});

check(function () {
  var reqs = Logic.buildRequirements({ inputs: ["csv"], transforms: ["dedupe"], outputs: ["csv"] });
  var joined = reqs.map(function (r) { return r.text; }).join(" ");
  assert.ok(joined.indexOf("duplicate") !== -1);
});

check(function () {
  var cases = Logic.buildEdgeCases({ inputs: ["email"], transforms: ["rename"], outputs: ["email"] });
  var joined = cases.join(" ");
  assert.ok(joined.indexOf("attachment") !== -1);
  assert.ok(joined.indexOf("filename") !== -1);
});

check(function () {
  var items = Logic.buildDataChecklist({ inputs: ["csv"], transforms: ["merge"], outputs: ["csv"], frequency: "daily", volume: "large" });
  var joined = items.join(" ");
  assert.ok(joined.indexOf("scheduled") !== -1);
  assert.ok(joined.indexOf("volume") !== -1);
});

check(function () {
  var crit = Logic.buildAcceptanceCriteria({ inputs: ["csv"], transforms: ["dedupe"], outputs: ["csv"], frequency: "weekly" });
  var joined = crit.join(" ");
  assert.ok(joined.indexOf("duplicates") !== -1);
  assert.ok(joined.indexOf("schedule") !== -1);
});

check(function () {
  var sheet = Logic.buildScopeSheet({ title: "  Weekly cleanup  ", inputs: ["csv"], transforms: ["merge"], outputs: ["spreadsheet"], frequency: "weekly", volume: "medium" });
  assert.strictEqual(sheet.title, "Weekly cleanup");
  assert.strictEqual(sheet.meta.frequency, "Weekly");
  assert.strictEqual(sheet.meta.volume, "1,000 to 100,000 rows / files");
  assert.ok(sheet.requirements.length > 0);
  assert.ok(sheet.edgeCases.length > 0);
  assert.ok(sheet.dataChecklist.length > 0);
  assert.ok(sheet.acceptanceCriteria.length > 0);
});

check(function () {
  var sheet = Logic.buildScopeSheet({ inputs: ["csv"], transforms: ["merge"], outputs: ["csv"] });
  assert.strictEqual(sheet.title, "Repetitive task scope");
});

check(function () {
  var sheet = Logic.buildScopeSheet({ title: "T", inputs: ["csv"], transforms: ["merge"], outputs: ["csv"] });
  var md = Logic.toMarkdown(sheet);
  assert.ok(md.indexOf("# T") === 0);
  assert.ok(md.indexOf("## Requirements") !== -1);
  assert.ok(md.indexOf("## Edge cases to confirm") !== -1);
  assert.ok(md.indexOf("## Data-handling checklist") !== -1);
  assert.ok(md.indexOf("## Acceptance criteria") !== -1);
  assert.ok(md.indexOf("1. ") !== -1);
});

check(function () {
  var sheet = Logic.buildScopeSheet({ inputs: ["folder"], transforms: ["split"], outputs: ["folder"] });
  var md = Logic.toMarkdown(sheet);
  assert.ok(md.indexOf("- [ ] ") !== -1);
});

console.log("ok - " + checks + " checks passed");
