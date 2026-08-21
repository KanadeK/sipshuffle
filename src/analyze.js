function parseCsv(text) {
  const source = text.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (quoted) {
      if (character === '"' && source[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === '"') {
      if (field !== "") {
        throw new TypeError("Unexpected quote in CSV field.");
      }
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && source[index + 1] === "\n") {
        index += 1;
      }
      row.push(field);
      if (row.some((cell) => cell !== "")) {
        rows.push(row);
      }
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  if (quoted) {
    throw new TypeError("Unclosed quoted CSV field.");
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell !== "")) {
      rows.push(row);
    }
  }
  return rows;
}

function combination(total, selected) {
  const count = Math.min(selected, total - selected);
  let result = 1;
  for (let index = 1; index <= count; index += 1) {
    result *= (total - count + index) / index;
  }
  return result;
}

export function exactBinomialUpperTail(successes, trials, probability) {
  if (!Number.isInteger(trials) || trials < 0) {
    throw new RangeError("trials must be a non-negative integer.");
  }
  if (!Number.isInteger(successes) || successes < 0 || successes > trials) {
    throw new RangeError("successes must be an integer from 0 to trials.");
  }
  if (typeof probability !== "number" || probability < 0 || probability > 1) {
    throw new RangeError("probability must be from 0 to 1.");
  }
  if (successes === 0) {
    return 1;
  }

  let tail = 0;
  for (let observed = successes; observed <= trials; observed += 1) {
    tail += combination(trials, observed) * probability ** observed *
      (1 - probability) ** (trials - observed);
  }
  return Math.min(1, tail);
}

function responseRows(plan, csvText) {
  if (plan?.formatVersion !== 1 || !plan.study || !Array.isArray(plan.assignments)) {
    throw new TypeError("Plan must be a SipShuffle formatVersion 1 host plan.");
  }
  const rows = parseCsv(csvText);
  const responseField = plan.study.type === "triangle" ? "selected_code" : "ranked_codes";
  const expectedHeader = ["panelist_id", responseField, "notes"];
  if (rows.length === 0 || rows[0].join("\0") !== expectedHeader.join("\0")) {
    throw new TypeError(`CSV header must be ${expectedHeader.join(",")}.`);
  }
  const responses = rows.slice(1);
  if (responses.length !== plan.assignments.length) {
    throw new RangeError(
      `Expected ${plan.assignments.length} response rows, received ${responses.length}.`,
    );
  }
  if (responses.some((row) => row.length !== 3)) {
    throw new TypeError("Every response row must contain exactly three CSV fields.");
  }

  const byPanelist = new Map();
  for (const row of responses) {
    const panelistId = row[0].trim();
    if (byPanelist.has(panelistId)) {
      throw new TypeError(`Duplicate response for ${panelistId}.`);
    }
    byPanelist.set(panelistId, row[1].trim());
  }
  for (const assignment of plan.assignments) {
    if (!byPanelist.has(assignment.panelistId)) {
      throw new TypeError(`Missing response for ${assignment.panelistId}.`);
    }
  }
  return byPanelist;
}

function analyzeTriangle(plan, responses) {
  let correct = 0;
  for (const assignment of plan.assignments) {
    const selected = responses.get(assignment.panelistId);
    if (!assignment.servings.some((serving) => serving.code === selected)) {
      throw new TypeError(
        `Code ${selected || "(blank)"} was not assigned to ${assignment.panelistId}.`,
      );
    }

    const sampleCounts = new Map();
    for (const serving of assignment.servings) {
      sampleCounts.set(serving.sampleId, (sampleCounts.get(serving.sampleId) ?? 0) + 1);
    }
    const oddSampleId = [...sampleCounts].find(([, count]) => count === 1)[0];
    const oddCode = assignment.servings.find(
      (serving) => serving.sampleId === oddSampleId,
    ).code;
    if (selected === oddCode) {
      correct += 1;
    }
  }

  const total = plan.assignments.length;
  const pValue = exactBinomialUpperTail(correct, total, 1 / 3);
  return {
    formatVersion: 1,
    title: plan.study.title,
    type: "triangle",
    responses: total,
    correct,
    incorrect: total - correct,
    accuracy: correct / total,
    chanceProbability: 1 / 3,
    pValue,
    signalAtFivePercent: pValue < 0.05,
  };
}

function analyzeRank(plan, responses) {
  const stats = new Map(plan.study.samples.map((sample) => [sample.id, {
    sampleId: sample.id,
    label: sample.label,
    rankTotal: 0,
    firstPlaceVotes: 0,
    observations: 0,
    positions: new Map(),
  }]));

  for (const assignment of plan.assignments) {
    const rankedCodes = responses.get(assignment.panelistId)
      .split(">")
      .map((code) => code.trim())
      .filter(Boolean);
    const assignedCodes = new Set(assignment.servings.map((serving) => serving.code));
    if (rankedCodes.length !== assignedCodes.size ||
        new Set(rankedCodes).size !== assignedCodes.size ||
        rankedCodes.some((code) => !assignedCodes.has(code))) {
      throw new TypeError(
        `${assignment.panelistId} must rank each assigned code exactly once.`,
      );
    }

    const servingByCode = new Map(assignment.servings.map((serving) => [serving.code, serving]));
    rankedCodes.forEach((code, index) => {
      const serving = servingByCode.get(code);
      const sample = stats.get(serving.sampleId);
      const rank = index + 1;
      sample.rankTotal += rank;
      sample.firstPlaceVotes += rank === 1 ? 1 : 0;
      sample.observations += 1;
      const position = sample.positions.get(serving.position) ?? { total: 0, count: 0 };
      position.total += rank;
      position.count += 1;
      sample.positions.set(serving.position, position);
    });
  }

  const samples = [...stats.values()].map((sample) => ({
    sampleId: sample.sampleId,
    label: sample.label,
    rankTotal: sample.rankTotal,
    averageRank: sample.rankTotal / sample.observations,
    firstPlaceVotes: sample.firstPlaceVotes,
    positionBreakdown: [...sample.positions].sort(([left], [right]) => left - right)
      .map(([servingPosition, position]) => ({
        servingPosition,
        observations: position.count,
        averageRank: position.total / position.count,
      })),
  })).sort((left, right) =>
    left.averageRank - right.averageRank || left.sampleId.localeCompare(right.sampleId));

  return {
    formatVersion: 1,
    title: plan.study.title,
    type: "rank",
    responses: plan.assignments.length,
    samples,
  };
}

export function analyzeResponses(plan, csvText) {
  const responses = responseRows(plan, csvText);
  if (plan.study.type === "triangle") {
    return analyzeTriangle(plan, responses);
  }
  if (plan.study.type === "rank") {
    return analyzeRank(plan, responses);
  }
  throw new TypeError(`Unsupported plan type: ${plan.study.type}`);
}
