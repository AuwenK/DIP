import { apiClient } from './client';

interface GeminiGenerateResponse {
  text: string;
}

export async function generateGeminiReply(prompt: string): Promise<string> {
  const res = await apiClient.post<GeminiGenerateResponse>('/gemini/generate', { prompt });
  return res.data.text ?? '';
}
