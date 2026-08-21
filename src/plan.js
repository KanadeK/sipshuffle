import { validateConfig } from "./config.js";
import {
  distributeTriangleSequences,
  williamsSequences,
} from "./designs.js";
import { allocateBlindCodes, createRandom, shuffle } from "./random.js";

function participantId(index) {
  return `P${String(index + 1).padStart(3, "0")}`;
}

export function buildPlan(input) {
  const config = validateConfig(input);
  const random = createRandom(`${config.type}\0${config.seed}`);
  const servingsPerPanelist = config.type === "triangle" ? 3 : config.samples.length;
  const codes = allocateBlindCodes(config.panelists * servingsPerPanelist, random);

  let sequencePool;
  let design;
  if (config.type === "triangle") {
    const symbols = distributeTriangleSequences(config.panelists, random);
    sequencePool = symbols.map((row) => row.map((symbol) =>
      config.samples[symbol === "A" ? 0 : 1].id));
    design = {
      method: "six-sequence-triangle",
      sequenceCount: 6,
      completeBlocks: Math.floor(config.panelists / 6),
      remainder: config.panelists % 6,
    };
  } else {
    const sampleIds = shuffle(config.samples.map((sample) => sample.id), random);
    const baseSequences = shuffle(williamsSequences(sampleIds), random);
    sequencePool = Array.from(
      { length: config.panelists },
      (_, index) => baseSequences[index % baseSequences.length],
    );
    design = {
      method: "williams",
      sequenceCount: baseSequences.length,
      completeBlocks: Math.floor(config.panelists / baseSequences.length),
      remainder: config.panelists % baseSequences.length,
    };
  }

  let codeIndex = 0;
  const assignments = sequencePool.map((sequence, index) => ({
    panelistId: participantId(index),
    servings: sequence.map((sampleId, position) => ({
      position: position + 1,
      code: codes[codeIndex++],
      sampleId,
    })),
  }));

  return {
    formatVersion: 1,
    study: config,
    design,
    assignments,
  };
}

export function participantProjection(plan) {
  return {
    formatVersion: plan.formatVersion,
    title: plan.study.title,
    type: plan.study.type,
    prompt: plan.study.prompt,
    panelists: plan.assignments.map((assignment) => ({
      panelistId: assignment.panelistId,
      blindCodes: assignment.servings.map((serving) => serving.code),
    })),
  };
}
