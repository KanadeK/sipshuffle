import { analyzeResponses } from "./analyze.js";
import { buildPlan, participantProjection } from "./plan.js";

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function csvCell(value) {
  let text = String(value ?? "");
  if (/^[=+\-@]/.test(text)) {
    text = `'${text}`;
  }
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function encodeCsv(rows) {
  return `${rows.map((row) => row.map(csvCell).join(",")).join("\n")}\n`;
}

function htmlDocument(title, body) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <style>
    :root { color-scheme: light; font: 16px/1.45 system-ui, sans-serif; color: #211c18; }
    body { max-width: 960px; margin: 0 auto; padding: 24px; background: #f6f1e8; }
    h1, h2 { line-height: 1.1; }
    table { width: 100%; border-collapse: collapse; background: #fff; }
    th, td { padding: 8px 10px; border: 1px solid #c9bca9; text-align: left; }
    .codes { display: flex; flex-wrap: wrap; gap: 12px; margin: 20px 0; }
    .code { min-width: 64px; padding: 14px; border: 2px solid #5b3a29; border-radius: 8px; text-align: center; font: 700 24px/1 monospace; background: #fff; }
    .ballot { padding: 24px; margin: 0 0 24px; border: 1px solid #c9bca9; background: #fff; break-after: page; }
    .write-line { height: 32px; border-bottom: 1px solid #5b3a29; }
    .muted { color: #6d6259; }
    @media print { body { max-width: none; padding: 0; background: #fff; } .ballot { border: 0; margin: 0; } }
  </style>
</head>
<body>
${body}
</body>
</html>
`;
}

function renderHostKey(plan) {
  const sampleLookup = new Map(plan.study.samples.map((sample) => [sample.id, sample.label]));
  const sampleRows = plan.study.samples.map((sample) =>
    `<tr><td>${escapeHtml(sample.id)}</td><td>${escapeHtml(sample.label)}</td></tr>`).join("\n");
  const assignmentRows = plan.assignments.flatMap((assignment) =>
    assignment.servings.map((serving) => `<tr>
      <td>${escapeHtml(assignment.panelistId)}</td>
      <td>${serving.position}</td>
      <td><strong>${escapeHtml(serving.code)}</strong></td>
      <td>${escapeHtml(serving.sampleId)}</td>
      <td>${escapeHtml(sampleLookup.get(serving.sampleId))}</td>
    </tr>`)).join("\n");

  return htmlDocument(`${plan.study.title} — host key`, `<h1>${escapeHtml(plan.study.title)}</h1>
<p><strong>Host-only key.</strong> Do not place this file with participant materials.</p>
<h2>Samples</h2>
<table><thead><tr><th>ID</th><th>Label</th></tr></thead><tbody>${sampleRows}</tbody></table>
<h2>Pour order</h2>
<table><thead><tr><th>Panelist</th><th>Position</th><th>Blind code</th><th>Sample ID</th><th>Sample label</th></tr></thead><tbody>${assignmentRows}</tbody></table>`);
}

function renderBallots(projection) {
  const ballots = projection.panelists.map((panelist) => {
    const codes = panelist.blindCodes.map((code) =>
      `<span class="code">${escapeHtml(code)}</span>`).join("");
    const response = projection.type === "triangle"
      ? "Write the one code that is different:"
      : "Write every code from best to worst, separated by &gt;:";
    return `<article class="ballot">
  <p class="muted">${escapeHtml(panelist.panelistId)}</p>
  <h1>${escapeHtml(projection.title)}</h1>
  <p>${escapeHtml(projection.prompt)}</p>
  <div class="codes">${codes}</div>
  <p><strong>${response}</strong></p>
  <div class="write-line"></div>
  <p>Notes</p>
  <div class="write-line"></div>
  <div class="write-line"></div>
</article>`;
  }).join("\n");
  return htmlDocument(`${projection.title} — ballots`, ballots);
}

function renderPourCsv(plan) {
  const sampleLookup = new Map(plan.study.samples.map((sample) => [sample.id, sample.label]));
  const rows = [["panelist_id", "position", "blind_code", "sample_id", "sample_label"]];
  for (const assignment of plan.assignments) {
    for (const serving of assignment.servings) {
      rows.push([
        assignment.panelistId,
        serving.position,
        serving.code,
        serving.sampleId,
        sampleLookup.get(serving.sampleId),
      ]);
    }
  }
  return encodeCsv(rows);
}

function renderResponseCsv(projection) {
  const responseField = projection.type === "triangle" ? "selected_code" : "ranked_codes";
  return encodeCsv([
    ["panelist_id", responseField, "notes"],
    ...projection.panelists.map((panelist) => [panelist.panelistId, "", ""]),
  ]);
}

function renderJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

export function buildArtifacts(input) {
  const plan = buildPlan(input);
  const projection = participantProjection(plan);
  const servingCount = plan.assignments.reduce(
    (total, assignment) => total + assignment.servings.length,
    0,
  );

  return new Map([
    ["host/plan.json", renderJson(plan)],
    ["host/pour-sheet.csv", renderPourCsv(plan)],
    ["host/host-key.html", renderHostKey(plan)],
    ["participants/ballots.html", renderBallots(projection)],
    ["participants/responses.csv", renderResponseCsv(projection)],
    ["receipt.json", renderJson({
      formatVersion: plan.formatVersion,
      title: plan.study.title,
      type: plan.study.type,
      seed: plan.study.seed,
      panelists: plan.assignments.length,
      servings: servingCount,
      design: plan.design,
    })],
  ]);
}

function renderResultsHtml(result) {
  if (result.type === "triangle") {
    return htmlDocument(`${result.title} — results`, `<h1>${escapeHtml(result.title)}</h1>
<p class="muted">Triangle-test summary</p>
<table><tbody>
  <tr><th>Responses</th><td>${result.responses}</td></tr>
  <tr><th>Correct</th><td>${result.correct}</td></tr>
  <tr><th>Incorrect</th><td>${result.incorrect}</td></tr>
  <tr><th>Accuracy</th><td>${(result.accuracy * 100).toFixed(1)}%</td></tr>
  <tr><th>Exact upper-tail probability</th><td>${result.pValue.toPrecision(6)}</td></tr>
</tbody></table>
<p><strong>${result.signalAtFivePercent ? "Signal at the 5% threshold." : "No signal at the 5% threshold."}</strong></p>
<p class="muted">The probability uses a one-third random-choice baseline. It does not establish effect size, practical importance, similarity, or professional compliance.</p>`);
  }

  const sampleRows = result.samples.map((sample) => `<tr>
    <td>${escapeHtml(sample.label)}</td>
    <td>${escapeHtml(sample.sampleId)}</td>
    <td>${sample.averageRank.toFixed(2)}</td>
    <td>${sample.rankTotal}</td>
    <td>${sample.firstPlaceVotes}</td>
  </tr>`).join("\n");
  return htmlDocument(`${result.title} — results`, `<h1>${escapeHtml(result.title)}</h1>
<p class="muted">Ranked-sample summary; lower average rank is better.</p>
<table><thead><tr><th>Sample</th><th>ID</th><th>Average rank</th><th>Rank total</th><th>First-place votes</th></tr></thead><tbody>${sampleRows}</tbody></table>
<p class="muted">Review the position breakdown in results.json before interpreting close scores.</p>`);
}

export function buildAnalysisArtifacts(plan, csvText) {
  const result = analyzeResponses(plan, csvText);
  return new Map([
    ["results.json", renderJson(result)],
    ["results.html", renderResultsHtml(result)],
  ]);
}
