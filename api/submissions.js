module.exports = async function handler(request, response) {
  if (request.method !== "GET") {
    response.status(405).json({ error: "Method not allowed." });
    return;
  }

  response.status(200).json({
    submissions: [],
    message: "Hosted MVP stores saved essays in the visitor browser. Add Supabase for shared teacher dashboards.",
  });
};
