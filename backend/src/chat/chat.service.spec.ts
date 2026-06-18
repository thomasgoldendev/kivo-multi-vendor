import { HttpException } from '@nestjs/common';
import { ChatService } from './chat.service';

describe('ChatService', () => {
  const realFetch = global.fetch;
  let service: ChatService;

  beforeEach(() => {
    service = new ChatService();
  });

  afterEach(() => {
    global.fetch = realFetch;
  });

  const mockFetch = (impl: { ok: boolean; status?: number; text: string }) => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: impl.ok,
      status: impl.status ?? 200,
      text: () => Promise.resolve(impl.text),
    }) as unknown as typeof fetch;
  };

  it('returns the parsed text response on success', async () => {
    mockFetch({ ok: true, text: JSON.stringify({ output: 'hello' }) });
    const res = await service.sendMessage('hi', 'session-1');
    expect(res).toEqual({ textResponse: 'hello', sources: [] });
  });

  it('throws BAD_GATEWAY when the upstream responds with an error', async () => {
    mockFetch({ ok: false, status: 502, text: 'boom' });
    await expect(service.sendMessage('hi', 's')).rejects.toThrow(HttpException);
  });

  it('throws when the upstream returns an empty body', async () => {
    mockFetch({ ok: true, text: '   ' });
    await expect(service.sendMessage('hi', 's')).rejects.toThrow(
      'empty response',
    );
  });

  it('throws when the upstream returns invalid JSON', async () => {
    mockFetch({ ok: true, text: 'not-json' });
    await expect(service.sendMessage('hi', 's')).rejects.toThrow(
      'invalid response',
    );
  });
});
