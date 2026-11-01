const SYSTEM_PROMPT = `You are a mystical folklore expert. Return only a valid JSON object without markdown code fences with these keys: title (short scenario title), category (one of: Nature & Animals, Body Signs, Everyday Objects, Cosmic & Signs), icon (a Font Awesome icon class like fa-feather, fa-star, or fa-key), meaning (short mystic meaning phrase), origin (folklore origin), description (detailed paragraph explaining the superstition and meaning), culturalNote (fun remedy or cultural tip).`;

function sendJson(response, status, body) {
    response.status(status).setHeader('Content-Type', 'application/json').end(JSON.stringify(body));
}

module.exports = async function handler(request, response) {
    if (request.method !== 'POST') {
        response.setHeader('Allow', 'POST');
        return sendJson(response, 405, { error: 'Method not allowed.' });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return sendJson(response, 503, { error: 'AI decoding is not configured on the server.' });
    }

    const scenario = typeof request.body?.scenario === 'string'
        ? request.body.scenario.trim()
        : '';
    if (!scenario || scenario.length > 500) {
        return sendJson(response, 400, { error: 'Enter a scenario between 1 and 500 characters.' });
    }

    const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const payload = {
        contents: [{ parts: [{ text: `Decode this scenario into a superstition/omen: "${scenario}"` }] }],
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        generationConfig: { responseMimeType: 'application/json' }
    };

    try {
        const upstream = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const result = await upstream.json();
        if (!upstream.ok) {
            console.error('Gemini API error:', upstream.status, result.error?.message || 'Unknown error');
            return sendJson(response, 502, { error: 'The AI service could not decode that scenario.' });
        }

        const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof text !== 'string' || !text.trim()) {
            console.error('Gemini API returned no text.');
            return sendJson(response, 502, { error: 'The AI service returned an empty response.' });
        }

        return sendJson(response, 200, { text: text.trim() });
    } catch (error) {
        console.error('Gemini request failed:', error);
        return sendJson(response, 502, { error: 'Unable to reach the AI service.' });
    }
};
