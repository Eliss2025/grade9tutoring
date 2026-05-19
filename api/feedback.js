const crypto = require("node:crypto");
const { createOpenAiFeedback } = require("../lib/feedback");

module.exports = async function handler(request, response) {
  if (request.method !== "POST") {
    response.status(405).json({ error: "Method not allowed." });
    return;
  }

  try {
    const submission = request.body || {};
    const feedback = await createOpenAiFeedback(submission);

    response.status(200).json({
      submission: {
        ...submission,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        feedback,
      },
    });
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
};
