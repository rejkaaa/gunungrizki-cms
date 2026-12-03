jest.mock('../../common/utils/sanitize.util', () => ({
  cleanHtml: (html: string) => html,
}));
jest.mock('../audit/audit.service', () => ({
  AuditService: class AuditService {},
}));
jest.mock('../../prisma/prisma.service', () => ({
  PrismaService: class PrismaService {},
}));

import { describe, expect, it, jest } from '@jest/globals';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { PrismaService } from '../../prisma/prisma.service';
import { PagesService } from './pages.service';
import { sanitizePageLayout } from './page-layout.util';

const contractLayoutV1 = JSON.parse(
  readFileSync(
    resolve(__dirname, '../../../../scripts/fixtures/page-layout-contract-v1.json'),
    'utf8',
  ),
) as Record<string, unknown>;

describe('PagesService page-layout media compatibility', () => {
  it('reads a v1 layout as hydrated v2 without rewriting the stored row', async () => {
    const mediaIds = [
      '11111111-1111-4111-8111-111111111111',
      '22222222-2222-4222-8222-222222222222',
      '33333333-3333-4333-8333-333333333333',
      '44444444-4444-4444-8444-444444444444',
    ];
    const media = mediaIds.map((id) => ({
      id,
      filename: `${id}.jpg`,
      storedName: `${id}.jpg`,
      alt: 'Foto kontrak',
      width: 1200,
      height: 800,
    }));
    const page = {
      id: 'page_contract',
      deletedAt: null,
      layoutData: structuredClone(contractLayoutV1),
    };
    const prisma = {
      page: {
        findUnique: jest.fn().mockResolvedValue(page),
        update: jest.fn(),
      },
      media: {
        findMany: jest.fn().mockResolvedValue(media),
      },
    };
    const service = new PagesService(
      prisma as unknown as PrismaService,
      {} as never,
    );

    const result = await service.findOne(page.id);
    const layout = result.layoutData as any;
    const blocks = layout.sections[0].blocks;

    expect(layout.version).toBe(2);
    expect(layout.sections[0].padding).toBe(13);
    expect(blocks.find((block: any) => block.id === 'contract-image').props.media.id)
      .toBe(mediaIds[0]);
    expect(blocks.find((block: any) => block.id === 'contract-gallery').props.mediaItems[0].id)
      .toBe(mediaIds[1]);
    expect(blocks.find((block: any) => block.id === 'contract-feature').props.media.id)
      .toBe(mediaIds[2]);
    expect(
      blocks.find((block: any) => block.id === 'contract-history').props.entries[0].media.id,
    ).toBe(mediaIds[3]);
    expect(page.layoutData).toEqual(contractLayoutV1);
    expect(prisma.page.update).not.toHaveBeenCalled();
  });

  it('validates and hydrates top-level and nested media references', async () => {
    const ids = {
      image: '11111111-1111-4111-8111-111111111111',
      gallery: '22222222-2222-4222-8222-222222222222',
      feature: '33333333-3333-4333-8333-333333333333',
      history: '44444444-4444-4444-8444-444444444444',
    };
    const media = Object.values(ids).map((id) => ({
      id,
      filename: `${id}.jpg`,
      storedName: `${id}.jpg`,
      alt: 'Foto arsip',
      width: 1200,
      height: 800,
    }));
    const prisma = {
      media: {
        count: jest.fn().mockResolvedValue(media.length),
        findMany: jest.fn().mockResolvedValue(media),
      },
    };
    const service = new PagesService(
      prisma as unknown as PrismaService,
      {} as never,
    );
    const layout = sanitizePageLayout({
      version: 2,
      sections: [
        {
          id: 'section_1',
          minRows: 8,
          mobileMinRows: 8,
          padding: 13,
          backgroundColor: '#ffffff',
          color: '#263238',
          blocks: [
            {
              id: 'image_1',
              component: 'image',
              x: 0,
              y: 0,
              w: 8,
              h: 4,
              props: { mediaId: ids.image },
            },
            {
              id: 'gallery_1',
              component: 'gallery',
              x: 8,
              y: 0,
              w: 8,
              h: 4,
              props: { mediaIds: [ids.gallery] },
            },
            {
              id: 'feature_1',
              component: 'feature-card',
              x: 16,
              y: 0,
              w: 8,
              h: 4,
              props: { mediaId: ids.feature },
            },
            {
              id: 'history_1',
              component: 'company-history',
              x: 0,
              y: 4,
              w: 24,
              h: 4,
              props: {
                entries: [
                  {
                    id: 'milestone_1',
                    year: '2000',
                    title: 'BPR berdiri',
                    description: 'Kantor pertama dibuka.',
                    mediaId: ids.history,
                  },
                ],
              },
            },
          ],
        },
      ],
    });

    await (service as any).validateLayoutMedia(layout);
    expect(prisma.media.count).toHaveBeenCalledWith({
      where: { id: { in: expect.arrayContaining(Object.values(ids)) } },
    });

    const result = await (service as any).withLayoutMedia({
      id: 'page_1',
      layoutData: layout,
    });
    const blocks = result.layoutData.sections[0].blocks;
    expect(blocks.find((block: any) => block.id === 'image_1').props.media.id).toBe(ids.image);
    expect(blocks.find((block: any) => block.id === 'gallery_1').props.mediaItems[0].id).toBe(ids.gallery);
    expect(blocks.find((block: any) => block.id === 'feature_1').props.media.id).toBe(ids.feature);
    expect(
      blocks.find((block: any) => block.id === 'history_1').props.entries[0].media.id,
    ).toBe(ids.history);
  });
});
