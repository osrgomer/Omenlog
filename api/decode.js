const SYSTEM_PROMPT = `You are a mystical folklore expert. Return only a valid JSON object without markdown code fences with these keys: title (short scenario title), category (one of: Nature & Animals, Body Signs, Everyday Objects, Cosmic & Signs), icon (a Font Awesome icon class like fa-feather, fa-star, or fa-key), meaning (short mystic meaning phrase), origin (folklore origin), description (detailed paragraph explaining the superstition and meaning), culturalNote (fun remedy or cultural tip).`;

function sendJson(response, status, body) {
    response.status(status).setHeader('Content-Type', 'application/json').end(JSON.stringify(body));
}

module.exports = async function handler(request, response) {
    if (request.method !== 'POST') {
        response.setHeader('Allow', 'POST');
        return sendJson(response, 405, { error: 'Method not allowed.' });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
        return sendJson(response, 503, { error: 'AI decoding is not configured on the server.' });
    }

    const scenario = typeof request.body?.scenario === 'string'
        ? request.body.scenario.trim()
        : '';
    if (!scenario || scenario.length > 500) {
        return sendJson(response, 400, { error: 'Enter a scenario between 1 and 500 characters.' });
    }

    const model = process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini';
    const apiUrl = 'https://openrouter.ai/api/v1/chat/completions';
    const payload = {
        model,
        messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: `Decode this scenario into a superstition/omen: "${scenario}"` }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7
    };

    try {
        const upstream = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${apiKey}`,
                'HTTP-Referer': 'https://omenlog.vercel.app/',
                'X-Title': 'OmenLog'
            },
            body: JSON.stringify(payload)
        });
        const result = await upstream.json();
        if (!upstream.ok) {
            console.error('OpenRouter API error:', upstream.status, result.error?.message || 'Unknown error');
            return sendJson(response, 502, { error: 'The AI service could not decode that scenario.' });
        }

        const text = result.choices?.[0]?.message?.content;
        if (typeof text !== 'string' || !text.trim()) {
            console.error('OpenRouter API returned no text.');
            return sendJson(response, 502, { error: 'The AI service returned an empty response.' });
        }

        return sendJson(response, 200, { text: text.trim() });
    } catch (error) {
        console.error('OpenRouter request failed:', error);
        return sendJson(response, 502, { error: 'Unable to reach the AI service.' });
    }
};
