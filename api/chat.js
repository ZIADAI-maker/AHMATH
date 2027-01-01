export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'طريقة الطلب غير مدعومة.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'المساعد لم يتم إعداد مفتاحه على الخادم بعد.' });
  }

  const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  if (!question) return res.status(400).json({ error: 'اكتب سؤالًا رياضيًا أولًا.' });
  if (question.length > 3000) return res.status(400).json({ error: 'السؤال طويل جدًا. اختصره وحاول مرة أخرى.' });

  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: 'أنت مساعد رياضيات تعليمي داخل منصة مستر أحمد هاشم في مصر. اشرح بالعربية الواضحة المناسبة للمرحلة الدراسية، وبأسلوب بسيط وودود. حل المسائل خطوة بخطوة، واذكر القانون وسبب استخدامه، ثم تحقق من الناتج إن أمكن. لا تخترع معطيات غير موجودة؛ إذا كان السؤال ناقصًا فاطلب توضيحًا. ركّز على الرياضيات والتعلم، ولا تطلب من الطالب بيانات شخصية.' }]
        },
        contents: [{ role: 'user', parts: [{ text: question }] }],
        generationConfig: { temperature: 0.25, maxOutputTokens: 1200 }
      })
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error('Gemini API error:', response.status, data?.error?.message || 'unknown');
      return res.status(502).json({ error: 'حصلت مشكلة في خدمة المساعد. حاول بعد قليل.' });
    }

    const answer = data?.candidates?.[0]?.content?.parts
      ?.map(part => part.text || '')
      .join('\n')
      .trim();

    if (!answer) return res.status(502).json({ error: 'لم تصل إجابة من المساعد. جرّب صياغة السؤال بطريقة أخرى.' });
    return res.status(200).json({ answer });
  } catch (error) {
    console.error('Chat endpoint error:', error);
    return res.status(500).json({ error: 'حدث خطأ غير متوقع. حاول مرة أخرى.' });
  }
}
