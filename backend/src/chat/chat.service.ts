import { Injectable, HttpException, HttpStatus } from '@nestjs/common';

@Injectable()
export class ChatService {
  private readonly webhookUrl: string;
  private readonly webhookSecret: string;

  constructor() {
    this.webhookUrl =
      process.env.N8N_WEBHOOK_URL ??
      'http://localhost:5678/webhook/cheebo-ai-chat';
    this.webhookSecret = process.env.N8N_WEBHOOK_SECRET ?? '';
  }

  async sendMessage(
    message: string,
    sessionId?: string,
  ): Promise<{ textResponse: string; sources: [] }> {
    const res = await fetch(this.webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.webhookSecret,
      },
      body: JSON.stringify({
        message,
        sessionId: sessionId ?? `anon-${Date.now()}`,
      }),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new HttpException(
        `AI service error (${res.status}): ${errBody}`,
        HttpStatus.BAD_GATEWAY,
      );
    }

    const raw = await res.text();
    if (!raw || raw.trim() === '') {
      throw new HttpException(
        'AI service returned empty response',
        HttpStatus.BAD_GATEWAY,
      );
    }

    let data: { output?: string; text?: string };
    try {
      data = JSON.parse(raw) as { output?: string; text?: string };
    } catch {
      throw new HttpException(
        'AI service returned invalid response',
        HttpStatus.BAD_GATEWAY,
      );
    }

    return {
      textResponse: data.output ?? data.text ?? '',
      sources: [],
    };
  }
}
