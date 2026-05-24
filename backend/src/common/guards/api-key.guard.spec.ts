import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ApiKeyGuard } from './api-key.guard';

/**
 * Builds a fake ExecutionContext whose underlying request carries the given
 * headers. The webhook handlers from n8n send `x-api-key`, so that is the
 * only header the guard inspects.
 */
const makeContext = (headers: Record<string, string>): ExecutionContext =>
  ({
    switchToHttp: () => ({
      getRequest: () => ({ headers }),
    }),
  }) as unknown as ExecutionContext;

describe('ApiKeyGuard', () => {
  const guard = new ApiKeyGuard();
  const ORIGINAL_SECRET = process.env.N8N_WEBHOOK_SECRET;

  afterEach(() => {
    if (ORIGINAL_SECRET === undefined) {
      delete process.env.N8N_WEBHOOK_SECRET;
    } else {
      process.env.N8N_WEBHOOK_SECRET = ORIGINAL_SECRET;
    }
  });

  it('allows the request when the key matches the configured secret', () => {
    process.env.N8N_WEBHOOK_SECRET = 'super-secret';
    expect(
      guard.canActivate(makeContext({ 'x-api-key': 'super-secret' })),
    ).toBe(true);
  });

  it('rejects when the header value does not match', () => {
    process.env.N8N_WEBHOOK_SECRET = 'super-secret';
    expect(() =>
      guard.canActivate(makeContext({ 'x-api-key': 'wrong-key' })),
    ).toThrow(UnauthorizedException);
  });

  it('rejects when the x-api-key header is missing entirely', () => {
    process.env.N8N_WEBHOOK_SECRET = 'super-secret';
    expect(() => guard.canActivate(makeContext({}))).toThrow(
      UnauthorizedException,
    );
  });

  it('rejects every request when the server has no secret configured', () => {
    delete process.env.N8N_WEBHOOK_SECRET;
    expect(() =>
      guard.canActivate(makeContext({ 'x-api-key': 'anything' })),
    ).toThrow(UnauthorizedException);
  });

  it('rejects when the configured secret is the empty string', () => {
    process.env.N8N_WEBHOOK_SECRET = '';
    expect(() => guard.canActivate(makeContext({ 'x-api-key': '' }))).toThrow(
      UnauthorizedException,
    );
  });
});
