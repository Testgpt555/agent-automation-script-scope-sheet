(function (root) {
  "use strict";

  var INPUT_OPTIONS = [
    { id: "csv", label: "CSV files" },
    { id: "spreadsheet", label: "Spreadsheet (Excel / Google Sheets)" },
    { id: "email", label: "Email attachments" },
    { id: "folder", label: "Folder of files" }
  ];

  var TRANSFORM_OPTIONS = [
    { id: "rename", label: "Rename" },
    { id: "merge", label: "Merge" },
    { id: "dedupe", label: "Dedupe" },
    { id: "reformat", label: "Reformat" },
    { id: "split", label: "Split" }
  ];

  var OUTPUT_OPTIONS = [
    { id: "csv", label: "CSV files" },
    { id: "spreadsheet", label: "Spreadsheet (Excel / Google Sheets)" },
    { id: "email", label: "Email attachments" },
    { id: "folder", label: "Folder of files" }
  ];

  var FREQUENCY_LABELS = {
    once: "One-off",
    daily: "Daily",
    weekly: "Weekly",
    monthly: "Monthly"
  };

  var VOLUME_LABELS = {
    small: "Under 1,000 rows / files",
    medium: "1,000 to 100,000 rows / files",
    large: "Over 100,000 rows / files"
  };

  function labelFor(options, id) {
    for (var i = 0; i < options.length; i++) {
      if (options[i].id === id) return options[i].label;
    }
    return id;
  }

  function uniqueValid(ids, options) {
    var seen = {};
    var out = [];
    if (!Array.isArray(ids)) return out;
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      if (seen[id]) continue;
      var valid = false;
      for (var j = 0; j < options.length; j++) {
        if (options[j].id === id) { valid = true; break; }
      }
      if (valid) { seen[id] = true; out.push(id); }
    }
    return out;
  }

  function normalizeInput(spec) {
    spec = spec || {};
    var title = typeof spec.title === "string" ? spec.title.trim() : "";
    return {
      title: title,
      inputs: uniqueValid(spec.inputs, INPUT_OPTIONS),
      transforms: uniqueValid(spec.transforms, TRANSFORM_OPTIONS),
      outputs: uniqueValid(spec.outputs, OUTPUT_OPTIONS),
      frequency: FREQUENCY_LABELS[spec.frequency] ? spec.frequency : "once",
      volume: VOLUME_LABELS[spec.volume] ? spec.volume : "small"
    };
  }

  function validate(spec) {
    var errors = [];
    var s = normalizeInput(spec);
    if (s.inputs.length === 0) errors.push("Pick at least one input type.");
    if (s.transforms.length === 0) errors.push("Pick at least one transformation.");
    if (s.outputs.length === 0) errors.push("Pick at least one output type.");
    return { ok: errors.length === 0, errors: errors };
  }

  function buildRequirements(spec) {
    var s = normalizeInput(spec);
    var reqs = [];
    var n = 1;

    var inputLabels = s.inputs.map(function (id) { return labelFor(INPUT_OPTIONS, id); });
    var outputLabels = s.outputs.map(function (id) { return labelFor(OUTPUT_OPTIONS, id); });

    reqs.push("Accept input from: " + inputLabels.join(", ") + ".");

    for (var i = 0; i < s.transforms.length; i++) {
      var t = s.transforms[i];
      if (t === "rename") {
        reqs.push("Rename files or columns according to a naming rule agreed before work starts.");
      } else if (t === "merge") {
        reqs.push("Merge the selected inputs into a single combined result, preserving a source column or filename so rows can be traced back.");
      } else if (t === "dedupe") {
        reqs.push("Remove duplicate records using a key agreed before work starts, and report how many rows were removed.");
      } else if (t === "reformat") {
        reqs.push("Reformat values (dates, numbers, text casing, column order) to a target format agreed before work starts.");
      } else if (t === "split") {
        reqs.push("Split the input into multiple outputs using a rule agreed before work starts (for example by column value or row count).");
      }
    }

    reqs.push("Produce output as: " + outputLabels.join(", ") + ".");
    reqs.push("Run " + FREQUENCY_LABELS[s.frequency].toLowerCase() + " on data volumes of: " + VOLUME_LABELS[s.volume].toLowerCase() + ".");
    reqs.push("Log a short run summary (rows in, rows out, errors) for each run.");

    return reqs.map(function (text, idx) {
      return { number: idx + 1, text: text };
    });
  }

  function buildEdgeCases(spec) {
    var s = normalizeInput(spec);
    var cases = [];

    cases.push("What should happen when an input file is empty or has only a header row?");
    cases.push("What should happen when a required column or field is missing?");

    if (s.inputs.indexOf("csv") !== -1 || s.inputs.indexOf("spreadsheet") !== -1) {
      cases.push("How should rows with inconsistent delimiters, quoting, or encoding be handled?");
      cases.push("How should blank cells and mixed date formats be treated?");
    }
    if (s.inputs.indexOf("email") !== -1) {
      cases.push("What should happen when an email has no attachment, or more than one?");
      cases.push("Should attachments with unexpected file types be skipped or flagged?");
    }
    if (s.inputs.indexOf("folder") !== -1) {
      cases.push("Should subfolders be included, and how are files with unexpected names handled?");
    }
    if (s.transforms.indexOf("dedupe") !== -1) {
      cases.push("When two records look like duplicates but differ in one field, which one is kept?");
    }
    if (s.transforms.indexOf("merge") !== -1) {
      cases.push("What should happen when input files have different column sets?");
    }
    if (s.transforms.indexOf("split") !== -1) {
      cases.push("What should happen when the split rule produces an empty group?");
    }
    if (s.transforms.indexOf("rename") !== -1) {
      cases.push("What should happen when a target filename already exists?");
    }
    if (s.outputs.indexOf("email") !== -1) {
      cases.push("What is the maximum attachment size, and what happens if output exceeds it?");
    }

    cases.push("What should happen when the run fails partway through?");

    return cases;
  }

  function buildDataChecklist(spec) {
    var s = normalizeInput(spec);
    var items = [];

    items.push("Confirm who owns the data and that they have permission to share it.");
    items.push("List any personal or sensitive fields and agree whether they must be removed or masked.");
    items.push("Agree where working files live and who can access them.");
    items.push("Agree how long input and output files are kept, and how they are deleted.");

    if (s.inputs.indexOf("email") !== -1 || s.outputs.indexOf("email") !== -1) {
      items.push("Confirm the mailbox or account used for sending and receiving, and who monitors it.");
    }
    if (s.volume === "large") {
      items.push("Confirm the machine or service that will run the task can handle the stated volume.");
    }
    if (s.frequency !== "once") {
      items.push("Confirm what happens if a scheduled run is missed or fails.");
    }

    items.push("Confirm no credentials are stored in plain text in files or scripts.");

    return items;
  }

  function buildAcceptanceCriteria(spec) {
    var s = normalizeInput(spec);
    var criteria = [];

    criteria.push("A sample run on representative data produces the agreed output without manual fixes.");
    criteria.push("Row or file counts before and after the run are reported and match expectations.");
    criteria.push("Every edge case listed above has a documented, agreed answer.");
    criteria.push("The run summary log is produced for each run.");

    if (s.frequency !== "once") {
      criteria.push("The task runs on the agreed schedule for at least two consecutive cycles without intervention.");
    }
    if (s.transforms.indexOf("dedupe") !== -1) {
      criteria.push("A spot check of removed duplicates shows only true duplicates were removed.");
    }
    if (s.transforms.indexOf("merge") !== -1) {
      criteria.push("Every input row can be traced to its source in the merged output.");
    }

    criteria.push("Handover notes explain how to run the task and what to do when it fails.");

    return criteria;
  }

  function buildScopeSheet(spec) {
    var s = normalizeInput(spec);
    var title = s.title || "Repetitive task scope";
    return {
      title: title,
      meta: {
        frequency: FREQUENCY_LABELS[s.frequency],
        volume: VOLUME_LABELS[s.volume],
        inputs: s.inputs.map(function (id) { return labelFor(INPUT_OPTIONS, id); }),
        transforms: s.transforms.map(function (id) { return labelFor(TRANSFORM_OPTIONS, id); }),
        outputs: s.outputs.map(function (id) { return labelFor(OUTPUT_OPTIONS, id); })
      },
      requirements: buildRequirements(s),
      edgeCases: buildEdgeCases(s),
      dataChecklist: buildDataChecklist(s),
      acceptanceCriteria: buildAcceptanceCriteria(s)
    };
  }

  function toMarkdown(sheet) {
    var lines = [];
    lines.push("# " + sheet.title);
    lines.push("");
    lines.push("**Frequency:** " + sheet.meta.frequency);
    lines.push("**Data volume:** " + sheet.meta.volume);
    lines.push("**Inputs:** " + sheet.meta.inputs.join(", "));
    lines.push("**Transformations:** " + sheet.meta.transforms.join(", "));
    lines.push("**Outputs:** " + sheet.meta.outputs.join(", "));
    lines.push("");

    lines.push("## Requirements");
    lines.push("");
    for (var i = 0; i < sheet.requirements.length; i++) {
      lines.push(sheet.requirements[i].number + ". " + sheet.requirements[i].text);
    }
    lines.push("");

    lines.push("## Edge cases to confirm");
    lines.push("");
    for (var j = 0; j < sheet.edgeCases.length; j++) {
      lines.push("- [ ] " + sheet.edgeCases[j]);
    }
    lines.push("");

    lines.push("## Data-handling checklist");
    lines.push("");
    for (var k = 0; k < sheet.dataChecklist.length; k++) {
      lines.push("- [ ] " + sheet.dataChecklist[k]);
    }
    lines.push("");

    lines.push("## Acceptance criteria");
    lines.push("");
    for (var m = 0; m < sheet.acceptanceCriteria.length; m++) {
      lines.push("- [ ] " + sheet.acceptanceCriteria[m]);
    }
    lines.push("");

    return lines.join("\n");
  }

  var api = {
    INPUT_OPTIONS: INPUT_OPTIONS,
    TRANSFORM_OPTIONS: TRANSFORM_OPTIONS,
    OUTPUT_OPTIONS: OUTPUT_OPTIONS,
    FREQUENCY_LABELS: FREQUENCY_LABELS,
    VOLUME_LABELS: VOLUME_LABELS,
    normalizeInput: normalizeInput,
    validate: validate,
    buildRequirements: buildRequirements,
    buildEdgeCases: buildEdgeCases,
    buildDataChecklist: buildDataChecklist,
    buildAcceptanceCriteria: buildAcceptanceCriteria,
    buildScopeSheet: buildScopeSheet,
    toMarkdown: toMarkdown
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.ScopeLogic = api;
  }
})(typeof window !== "undefined" ? window : null);
