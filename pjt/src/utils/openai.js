export async function openaiChat(messages, options = {}) {
  const key = import.meta.env.VITE_OPENAI_API_KEY;
  const model = import.meta.env.VITE_OPENAI_MODEL || 'gpt-5-mini';

  if (!key) {
    throw new Error('VITE_OPENAI_API_KEY가 설정되지 않았습니다.');
  }

  const maxCompletionTokens =
    options.max_completion_tokens ?? options.max_tokens ?? 500;

  const body = {
    model,
    messages,
    max_completion_tokens: maxCompletionTokens,
  };

  // temperature를 명시적으로 지원하는 모델에만 추가
  if (options.temperature !== undefined && options.temperature !== null) {
    const temp = options.temperature;
    if (temp === 1 || model.startsWith('gpt-4o') || model.startsWith('gpt-4') || model.startsWith('gpt-3.5')) {
      body.temperature = temp;
    }
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const responseText = await response.text();
    throw new Error(`OpenAI API 오류 ${response.status}: ${responseText}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content ?? '';
}