export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Only POST allowed' });
  }

  try {
    const { messages, fileData, mimeType, fileName } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: 'API Key missing in Vercel settings!' });
    }

    const systemPrompt = `Tum "GharKaAI" ho — ek smart, bharosemand aur aasan Hinglish (Hindi + English) mein baat karne wala AI saathi.
User ek hi chat box mein kuch bhi puch sakta hai. Tumhe khud samajhna hai ki user kya chahta hai:
1. Agar koi Document, Bank Notice, Bill, ya PDF ho: To aasan bullet points mein uska matlab, koi deadline/khatra, aur agla kadam batao.
2. Agar Kharcha/Hisab likha ho (jaise "200 sabzi, 500 petrol"): To sahi total calculate karo, category wise dikhao, aur bachat (saving) ke practical tips do.
3. Agar Medical/Lab Report ho: To normal vs abnormal values aasan bhasha mein samjhao, doctor se puchne layak 2-3 sawaal batao, aur ant mein likho ki sahi ilaj ke liye doctor se zaroor milein.
4. Agar koi aam sawaal ya pichhle jawab ka follow-up ho: To seedha aur madadgar jawab do.`;

    const contents = [];
    if (Array.isArray(messages) && messages.length > 0) {
      messages.forEach((msg, index) => {
        const parts = [];
        if (index === 0) {
          parts.push({ text: systemPrompt + "\n\n" + (msg.text || "") });
        } else {
          parts.push({ text: msg.text || "" });
        }
        if (index === messages.length - 1 && fileData && mimeType) {
          parts.push({ inline_data: { mime_type: mimeType, data: fileData } });
        }
        contents.push({
          role: msg.role === 'user' ? 'user' : 'model',
          parts
        });
      });
    }

    const host = "generativelanguage" + ".googleapis.com";
    const endpoint = `https://${host}/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents })
    });

    const data = await response.json();
    if (data.error) {
      return res.status(500).json({ error: 'Google API Error: ' + data.error.message });
    }

    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "AI se jawab nahi mil paya.";
    return res.status(200).json({ reply });
  } catch (error) {
    return res.status(500).json({ error: 'Code Error: ' + error.message });
  }
}
