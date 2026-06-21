import { validateEnv } from './validate-env';

const REQUIRED = [
  'BETTER_AUTH_SECRET',
  'DB_PASSWORD',
  'DB_NAME',
  'STRIPE_SECRET_KEY',
  'STRIPE_WEBHOOK_SECRET',
  'STRIPE_PREMIUM_PRICE_ID',
];

describe('validateEnv', () => {
  const original = process.env;

  beforeEach(() => {
    // Start from a clean slate each test so leftover env does not leak in.
    process.env = {};
    for (const key of REQUIRED) process.env[key] = 'set';
  });

  afterEach(() => {
    process.env = original;
    jest.restoreAllMocks();
  });

  it('does nothing when all required variables are present', () => {
    process.env.NODE_ENV = 'production';
    expect(() => validateEnv()).not.toThrow();
  });

  it('throws in production when a required variable is missing', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.STRIPE_SECRET_KEY;

    expect(() => validateEnv()).toThrow('STRIPE_SECRET_KEY');
  });

  it('requires STRIPE_PREMIUM_PRICE_ID in production', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.STRIPE_PREMIUM_PRICE_ID;

    expect(() => validateEnv()).toThrow('STRIPE_PREMIUM_PRICE_ID');
  });

  it('lists every missing variable in the error message', () => {
    process.env.NODE_ENV = 'production';
    delete process.env.DB_NAME;
    delete process.env.BETTER_AUTH_SECRET;

    expect(() => validateEnv()).toThrow(/DB_NAME/);
    expect(() => validateEnv()).toThrow(/BETTER_AUTH_SECRET/);
  });

  it('treats an empty or whitespace value as missing', () => {
    process.env.NODE_ENV = 'production';
    process.env.DB_PASSWORD = '   ';

    expect(() => validateEnv()).toThrow('DB_PASSWORD');
  });

  it('only warns (does not throw) outside production', () => {
    process.env.NODE_ENV = 'development';
    delete process.env.DB_PASSWORD;
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

    expect(() => validateEnv()).not.toThrow();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0][0]).toContain('DB_PASSWORD');
  });
});
