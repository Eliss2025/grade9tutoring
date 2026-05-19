module.exports = async function handler(request, response) {
  if (request.method !== "POST") {
    response.status(405).json({ error: "Method not allowed." });
    return;
  }

  try {
    const { plan, email } = request.body || {};

    if (!process.env.STRIPE_SECRET_KEY) {
      response.status(200).json({
        message: "Stripe secret key is not configured yet. Add STRIPE_SECRET_KEY and price IDs in Vercel.",
      });
      return;
    }

    const price =
      plan === "teacher" ? process.env.STRIPE_TEACHER_PRICE_ID : process.env.STRIPE_STUDENT_PRICE_ID;

    if (!price) {
      response.status(200).json({
        message: `Stripe price ID missing for ${plan}. Add it to the Vercel environment variables.`,
      });
      return;
    }

    const publicUrl = process.env.PUBLIC_URL || "https://grade9tutoring.co.uk";
    const params = new URLSearchParams({
      mode: "subscription",
      "line_items[0][price]": price,
      "line_items[0][quantity]": "1",
      customer_email: email || "student@example.com",
      success_url: `${publicUrl}/?payment=success#pricing`,
      cancel_url: `${publicUrl}/?payment=cancelled#pricing`,
    });

    const stripeResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params,
    });

    const data = await stripeResponse.json();

    if (!stripeResponse.ok) {
      throw new Error(data.error?.message || "Stripe request failed.");
    }

    response.status(200).json({ url: data.url });
  } catch (error) {
    response.status(500).json({ error: error.message });
  }
};
