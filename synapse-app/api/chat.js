// This file runs on Vercel's server, NEVER in the user's browser.
// That's what keeps your API key secret and safe.
// It talks to Google's Gemini API (free tier, no credit card needed).

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Only POST requests are allowed here." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({
      error: "No API key found. Add GEMINI_API_KEY in your Vercel project settings.",
    });
  }

  const { system, messages } = req.body;

  // Gemini uses "model" instead of "assistant" for the AI's turns.
  const contents = (messages || []).map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const MODEL = "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

  try {
    const geminiRes = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents,
      }),
    });

    const data = await geminiRes.json();

    if (!geminiRes.ok) {
      return res.status(geminiRes.status).json({ error: data.error?.message || "Gemini API error" });
    }

    // Normalize Gemini's response shape into the same shape the app already
    // expects (so the front-end code doesn't need to change at all).
    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text).join("\n") || "";
    return res.status(200).json({ content: [{ type: "text", text }] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
