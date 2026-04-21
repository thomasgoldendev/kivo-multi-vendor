import { Injectable, HttpException, HttpStatus } from '@nestjs/common';

@Injectable()
export class ChatService {
  private readonly apiUrl: string;
  private readonly apiKey: string;
  private readonly workspace: string;

  constructor() {
    this.apiUrl = process.env.ANYTHINGLLM_URL ?? 'http://localhost:3001';
    this.apiKey = process.env.ANYTHINGLLM_API_KEY ?? '';
    this.workspace = process.env.ANYTHINGLLM_WORKSPACE ?? 'my-workspace';
  }

  async sendMessage(
    message: string,
    sessionId?: string,
  ): Promise<{ textResponse: string; sources: any[] }> {
    const url = `${this.apiUrl}/api/v1/workspace/${this.workspace}/chat`;

    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message,
        mode: 'chat',
        ...(sessionId ? { sessionId } : {}),
      }),
    });

    if (!res.ok) {
      throw new HttpException('AI service unavailable', HttpStatus.BAD_GATEWAY);
    }

    const data = await res.json();
    return {
      textResponse: data.textResponse ?? '',
      sources: data.sources ?? [],
    };
  }
}
