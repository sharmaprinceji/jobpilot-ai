export interface GenerateTextOptions {
  systemInstruction?: string;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface LLMProvider {
  generateText(
    prompt: string,
    options?: GenerateTextOptions,
  ): Promise<string>;
}