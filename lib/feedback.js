const FEEDBACK_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "indicative_level",
    "indicative_grade_range",
    "ao_breakdown",
    "www",
    "ebi",
    "next_target",
    "upgraded_paragraph",
    "disclaimer",
  ],
  properties: {
    indicative_level: { type: "string" },
    indicative_grade_range: { type: "string" },
    disclaimer: { type: "string" },
    ao_breakdown: {
      type: "object",
      additionalProperties: false,
      required: ["AO1", "AO2", "AO3", "AO4", "AO5", "AO6"],
      properties: {
        AO1: { type: "string" },
        AO2: { type: "string" },
        AO3: { type: "string" },
        AO4: { type: "string" },
        AO5: { type: "string" },
        AO6: { type: "string" },
      },
    },
    www: { type: "array", items: { type: "string" } },
    ebi: { type: "array", items: { type: "string" } },
    next_target: { type: "string" },
    upgraded_paragraph: { type: "string" },
  },
};

function createDemoFeedback({ examBoard, questionType, question, answer }) {
  const taskLabel = questionType.startsWith(examBoard) ? questionType : `${examBoard} ${questionType}`;
  const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;
  const hasQuotes = /["']/.test(answer);
  const mentionsMethod =
    /(metaphor|simile|imagery|structure|contrast|verb|adjective|noun|semantic field|form|tone|symbolism)/i.test(
      answer,
    );
  const mentionsContext =
    /(jacobean|victorian|shakespeare|dickens|shelley|priestley|context|audience|society|patriarchal|class|religion)/i.test(
      answer,
    );

  const indicativeLevel = wordCount > 260 && hasQuotes && mentionsMethod && mentionsContext
    ? "Level 5"
    : wordCount > 170 && hasQuotes && mentionsMethod
      ? "Level 4"
      : "Level 3";

  const indicativeGradeRange = indicativeLevel === "Level 5" ? "7-8" : indicativeLevel === "Level 4" ? "6-7" : "4-5";

  return {
    source: "demo",
    indicative_level: indicativeLevel,
    indicative_grade_range: indicativeGradeRange,
    disclaimer: "Indicative feedback only; not official marking.",
    ao_breakdown: {
      AO1: "Clear understanding of the task with a developing line of argument.",
      AO2: mentionsMethod
        ? "Some method analysis is present. Move higher by analysing individual words more precisely."
        : "Method analysis is limited. Add accurate subject terminology and explain effects.",
      AO3: mentionsContext
        ? "Context is relevant. Link it more directly to writer's intention."
        : "Context needs to be relevant, brief, and connected to meaning.",
      AO4: "Ideas are generally communicated clearly.",
      AO5: "The argument has a logical direction but needs stronger paragraph shaping.",
      AO6: "Check technical accuracy, punctuation, and sentence control.",
    },
    www: ["Relevant focus on the question.", "Clear attempt to explain meaning."],
    ebi: ["Zoom in on one key word in each paragraph.", "Link method choices to writer's purpose."],
    next_target: "Use one embedded quotation, one method term, and one key-word zoom in per paragraph.",
    upgraded_paragraph: `In a stronger ${taskLabel} response, the paragraph would link evidence, method and meaning more tightly. For example: Shakespeare presents ambition as dangerous because it pushes Macbeth beyond moral limits. The phrase "vaulting ambition" uses a metaphor of uncontrolled movement, suggesting Macbeth understands that his desire may overreach itself. This connects to ${question}, because ambition becomes the force that drives his tragic fall.`,
  };
}

async function createOpenAiFeedback(submission) {
  if (!process.env.OPENAI_API_KEY) {
    return createDemoFeedback(submission);
  }

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      input: [
        {
          role: "system",
          content:
            "You are a GCSE English Language and Literature feedback assistant. Give supportive, specific, exam-board aligned feedback. Do not claim official marking. Do not write a full essay for the student. Return only the requested structured output.",
        },
        {
          role: "user",
          content: `Exam board: ${submission.examBoard}
Question type: ${submission.questionType}
Question: ${submission.question}
Student answer:
${submission.answer}`,
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "gcse_english_feedback",
          strict: true,
          schema: FEEDBACK_SCHEMA,
        },
      },
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "OpenAI request failed.");
  }

  const text = data.output_text || data.output?.flatMap((item) => item.content || []).find((item) => item.type === "output_text")?.text;
  return JSON.parse(text);
}

module.exports = {
  createDemoFeedback,
  createOpenAiFeedback,
};
