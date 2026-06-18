import { Test, TestingModule } from '@nestjs/testing';
import { SettingsService } from './settings.service';
import { PrismaService } from '../prisma/prisma.service';

interface PrismaMock {
  setting: { findUnique: jest.Mock; upsert: jest.Mock };
}

describe('SettingsService', () => {
  let service: SettingsService;
  let prisma: PrismaMock;

  beforeEach(async () => {
    prisma = { setting: { findUnique: jest.fn(), upsert: jest.fn() } };
    const moduleRef: TestingModule = await Test.createTestingModule({
      providers: [
        SettingsService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();
    service = moduleRef.get<SettingsService>(SettingsService);
  });

  describe('getSettings', () => {
    it('falls back to defaults when nothing is stored', async () => {
      prisma.setting.findUnique.mockResolvedValue(null);
      expect(await service.getSettings()).toEqual({
        logoUrl: null,
        platformName: 'Cheebo',
      });
    });

    it('returns stored values when present', async () => {
      prisma.setting.findUnique
        .mockResolvedValueOnce({ value: '/uploads/platform/logo.png' })
        .mockResolvedValueOnce({ value: 'My Shop' });
      expect(await service.getSettings()).toEqual({
        logoUrl: '/uploads/platform/logo.png',
        platformName: 'My Shop',
      });
    });
  });

  it('uploadLogo upserts the logo setting and returns its URL', async () => {
    prisma.setting.upsert.mockResolvedValue({});
    const res = await service.uploadLogo({ filename: 'l.png' } as never);
    expect(res).toEqual({ logoUrl: '/uploads/platform/l.png' });
    expect(prisma.setting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { key: 'platformLogo' } }),
    );
  });

  it('setPlatformName upserts the name setting', async () => {
    prisma.setting.upsert.mockResolvedValue({});
    const res = await service.setPlatformName('Cheebo Pro');
    expect(res).toEqual({ platformName: 'Cheebo Pro' });
    expect(prisma.setting.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ where: { key: 'platformName' } }),
    );
  });
});
