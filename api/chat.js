export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Only POST allowed' });
  }

  try {
    const { mode, text, imageBase64, mimeType } = req.body || {};
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: 'API Key missing in Vercel settings!' });
    }

    let systemInstruction = "";
    if (mode === 'kaagaz') {
      systemInstruction = "Tum GharKaAI ho. User ke document, bank notice, ya bill ko bahut hi aasan aur saral Hinglish (Hindi + English) mein samjhao. Bullet points mein batao ki is kaagaz ka kya matlab hai, koi khatra ya deadline hai kya, aur user ko agla kadam kya uthana chahiye.";
    } else if (mode === 'kharcha') {
      systemInstruction = "Tum GharKaAI ke Budget Coach ho. User ne jo kharche likhe hain unka sahi total calculate karke dikhao, category wise baanto, aur aasan Hinglish mein bachat (saving) karne ke 2-3 practical tips do.";
    } else if (mode === 'report') {
      systemInstruction = "Tum GharKaAI ke Medical Report Translator ho. Lab/blood test report ki values ko aasan Hinglish mein samjhao (kaunsi value normal hai aur kaunsi kam/zyada). Saath mein doctor se puchne layak 2-3 zaroori sawaal batao. Ant mein ek chota sa note zaroor likho ki yeh sirf samajhne ke liye hai, sahi ilaj ke liye doctor se milein.";
    }

    const parts = [{ text: `${systemInstruction}\n\nUser ka sawal/data: ${text || 'Is photo ko samjhao'}` }];
    if (imageBase64 && mimeType) {
      parts.push({ inline_data: { mime_type: mimeType, data: imageBase64 } });
    }

    const host = "generativelanguage" + ".googleapis.com";
    const endpoint = `https://${host}/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts }] })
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
