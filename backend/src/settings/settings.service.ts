import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';

const LOGO_KEY = 'platformLogo';
const NAME_KEY = 'platformName';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getSettings(): Promise<{
    logoUrl: string | null;
    platformName: string;
  }> {
    const [logo, name] = await Promise.all([
      this.prisma.setting.findUnique({ where: { key: LOGO_KEY } }),
      this.prisma.setting.findUnique({ where: { key: NAME_KEY } }),
    ]);
    return {
      logoUrl: logo?.value ?? null,
      platformName: name?.value ?? 'Cheebo',
    };
  }

  async uploadLogo(file: Express.Multer.File): Promise<{ logoUrl: string }> {
    const logoUrl = `/uploads/platform/${file.filename}`;
    await this.prisma.setting.upsert({
      where: { key: LOGO_KEY },
      create: { key: LOGO_KEY, value: logoUrl },
      update: { value: logoUrl },
    });
    return { logoUrl };
  }

  async setPlatformName(name: string): Promise<{ platformName: string }> {
    await this.prisma.setting.upsert({
      where: { key: NAME_KEY },
      create: { key: NAME_KEY, value: name },
      update: { value: name },
    });
    return { platformName: name };
  }
}
