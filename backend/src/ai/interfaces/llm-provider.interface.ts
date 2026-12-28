export interface GenerateTextOptions {
  systemInstruction?: string;
  temperature?: number;
  maxOutputTokens?: number;
  responseMimeType?: 'text/plain' | 'application/json';
  responseJsonSchema?: unknown;
}

export interface LLMProvider {
  generateText(
    prompt: string,
    options?: GenerateTextOptions,
  ): Promise<string>;
}