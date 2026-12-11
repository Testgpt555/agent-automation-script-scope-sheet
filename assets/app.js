(function () {
  "use strict";

  var Logic = window.ScopeLogic;

  function el(id) { return document.getElementById(id); }

  function renderCheckboxes(container, options, name) {
    container.innerHTML = "";
    options.forEach(function (opt) {
      var label = document.createElement("label");
      var input = document.createElement("input");
      input.type = "checkbox";
      input.name = name;
      input.value = opt.id;
      label.appendChild(input);
      label.appendChild(document.createTextNode(opt.label));
      container.appendChild(label);
    });
  }

  function checkedValues(name) {
    var nodes = document.querySelectorAll('input[name="' + name + '"]:checked');
    var out = [];
    for (var i = 0; i < nodes.length; i++) out.push(nodes[i].value);
    return out;
  }

  function readSpec() {
    return {
      title: el("task-title").value,
      inputs: checkedValues("inputs"),
      transforms: checkedValues("transforms"),
      outputs: checkedValues("outputs"),
      frequency: el("frequency").value,
      volume: el("volume").value
    };
  }

  function clearCheckboxes() {
    var nodes = document.querySelectorAll('input[type="checkbox"]');
    for (var i = 0; i < nodes.length; i++) nodes[i].checked = false;
  }

  function appendList(parent, tag, items, ordered) {
    var list = document.createElement(tag);
    items.forEach(function (item) {
      var li = document.createElement("li");
      li.textContent = item;
      list.appendChild(li);
    });
    parent.appendChild(list);
  }

  function renderSheet(sheet) {
    var body = el("result-body");
    body.innerHTML = "";

    el("result-title").textContent = sheet.title;

    var meta = document.createElement("p");
    meta.className = "meta";
    meta.textContent = "Frequency: " + sheet.meta.frequency +
      " | Volume: " + sheet.meta.volume +
      " | Inputs: " + sheet.meta.inputs.join(", ") +
      " | Transformations: " + sheet.meta.transforms.join(", ") +
      " | Outputs: " + sheet.meta.outputs.join(", ");
    body.appendChild(meta);

    var h1 = document.createElement("h3");
    h1.textContent = "Requirements";
    body.appendChild(h1);
    var reqItems = sheet.requirements.map(function (r) { return r.number + ". " + r.text; });
    appendList(body, "ol", reqItems, true);

    var h2 = document.createElement("h3");
    h2.textContent = "Edge cases to confirm";
    body.appendChild(h2);
    appendList(body, "ul", sheet.edgeCases, false);

    var h3 = document.createElement("h3");
    h3.textContent = "Data-handling checklist";
    body.appendChild(h3);
    appendList(body, "ul", sheet.dataChecklist, false);

    var h4 = document.createElement("h3");
    h4.textContent = "Acceptance criteria";
    body.appendChild(h4);
    appendList(body, "ul", sheet.acceptanceCriteria, false);
  }

  function showError(message) {
    var box = el("form-error");
    if (message) {
      box.textContent = message;
      box.hidden = false;
    } else {
      box.textContent = "";
      box.hidden = true;
    }
  }

  function showStatus(message) {
    var box = el("copy-status");
    if (message) {
      box.textContent = message;
      box.hidden = false;
    } else {
      box.textContent = "";
      box.hidden = true;
    }
  }

  var currentSheet = null;

  function handleSubmit(event) {
    event.preventDefault();
    var spec = readSpec();
    var check = Logic.validate(spec);
    if (!check.ok) {
      showError(check.errors.join(" "));
      el("result").hidden = true;
      return;
    }
    showError("");
    currentSheet = Logic.buildScopeSheet(spec);
    renderSheet(currentSheet);
    el("result").hidden = false;
    showStatus("");
    el("result").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleReset() {
    el("scope-form").reset();
    clearCheckboxes();
    showError("");
    showStatus("");
    currentSheet = null;
    el("result").hidden = true;
  }

  function copyMarkdown() {
    if (!currentSheet) return;
    var md = Logic.toMarkdown(currentSheet);
    function done() { showStatus("Markdown copied to clipboard."); }
    function fail() { showStatus("Copy failed. Use Download .md instead."); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(done, fail);
    } else {
      fail();
    }
  }

  function downloadMarkdown() {
    if (!currentSheet) return;
    var md = Logic.toMarkdown(currentSheet);
    var blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "scope-sheet.md";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showStatus("Downloaded scope-sheet.md");
  }

  function init() {
    renderCheckboxes(el("inputs-group"), Logic.INPUT_OPTIONS, "inputs");
    renderCheckboxes(el("transforms-group"), Logic.TRANSFORM_OPTIONS, "transforms");
    renderCheckboxes(el("outputs-group"), Logic.OUTPUT_OPTIONS, "outputs");

    el("scope-form").addEventListener("submit", handleSubmit);
    el("reset-btn").addEventListener("click", handleReset);
    el("copy-md").addEventListener("click", copyMarkdown);
    el("download-md").addEventListener("click", downloadMarkdown);
    el("print-btn").addEventListener("click", function () { window.print(); });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
