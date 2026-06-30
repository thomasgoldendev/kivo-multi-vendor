import type { PrismaClient } from '../generated/prisma/client';

/** Setting key holding the admin-configurable platform name. */
const PLATFORM_NAME_KEY = 'platformName';

/** Name used before an admin sets one, or if the lookup fails. */
export const DEFAULT_PLATFORM_NAME = 'Cheebo';

/**
 * Reads the admin-configurable platform name used in user-facing copy such as
 * outbound emails. Falls back to {@link DEFAULT_PLATFORM_NAME} when the setting
 * is unset or the read fails, so transactional email is never blocked by a
 * settings lookup. Accepts any Prisma client (the Nest `PrismaService` or the
 * standalone better-auth client) since both expose the `setting` model.
 */
export async function getPlatformName(
  prisma: Pick<PrismaClient, 'setting'>,
): Promise<string> {
  try {
    const row = await prisma.setting.findUnique({
      where: { key: PLATFORM_NAME_KEY },
    });
    return row?.value?.trim() || DEFAULT_PLATFORM_NAME;
  } catch {
    return DEFAULT_PLATFORM_NAME;
  }
}
