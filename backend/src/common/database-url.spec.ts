import { buildDatabaseUrl } from './database-url';

describe('buildDatabaseUrl', () => {
  const original = process.env;

  beforeEach(() => {
    process.env = {};
  });

  afterEach(() => {
    process.env = original;
  });

  it('returns DATABASE_URL verbatim when it is set', () => {
    process.env.DATABASE_URL = 'mariadb://u:p@db:3306/custom';
    expect(buildDatabaseUrl()).toBe('mariadb://u:p@db:3306/custom');
  });

  it('falls back to sensible defaults when nothing is set', () => {
    expect(buildDatabaseUrl()).toBe('mariadb://root:@localhost:3306/cheebo');
  });

  it('assembles the URL from the individual DB_* parts', () => {
    process.env.DB_HOST = 'mariadb';
    process.env.DB_PORT = '3307';
    process.env.DB_USER = 'app';
    process.env.DB_PASSWORD = 'secret';
    process.env.DB_NAME = 'cheebo_prod';

    expect(buildDatabaseUrl()).toBe(
      'mariadb://app:secret@mariadb:3307/cheebo_prod',
    );
  });
});
