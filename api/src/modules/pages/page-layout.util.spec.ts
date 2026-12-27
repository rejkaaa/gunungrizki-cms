import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, jest } from '@jest/globals';
jest.mock('../../common/utils/sanitize.util', () => ({
  cleanHtml: (html: string) => html,
}));

import { PAGE_BLOCK_TYPES, sanitizePageLayout } from './page-layout.util';

describe('sanitizePageLayout', () => {
  const layoutWithPadding = (version: 1 | 2, padding: unknown) => ({
    version,
    sections: [
      {
        id: 'padding-section',
        minRows: 4,
        ...(version === 2 ? { mobileMinRows: 4 } : {}),
        padding,
        backgroundColor: '#ffffff',
        color: '#263238',
        blocks: [],
      },
    ],
  });

  it.each([1, 2] as const)(
    'normalizes v%s input to v2 and preserves only canonical padding values',
    (version) => {
      for (const padding of [13, 26, 39]) {
        const layout = sanitizePageLayout(layoutWithPadding(version, padding));
        expect(layout.version).toBe(2);
        expect(layout.sections[0].padding).toBe(padding);
      }
    },
  );

  it.each([1, 2] as const)(
    'normalizes invalid padding in v%s input to 13',
    (version) => {
      for (const padding of [0, 12, 20, 52, '26', null]) {
        const layout = sanitizePageLayout(layoutWithPadding(version, padding));
        expect(layout.sections[0].padding).toBe(13);
      }
    },
  );

  it.each(PAGE_BLOCK_TYPES)(
    'continues accepting persisted block kind %s',
    (component) => {
      const layout = sanitizePageLayout({
        version: 2,
        sections: [
          {
            id: 'section_1',
            minRows: 4,
            mobileMinRows: 4,
            padding: 13,
            backgroundColor: '#ffffff',
            color: '#263238',
            blocks: [
              {
                id: 'block_1',
                component,
                x: 0,
                y: 0,
                w: 8,
                h: 3,
                props: {},
              },
            ],
          },
        ],
      });

      expect(layout.sections[0].blocks[0].component).toBe(component);
    },
  );

  it('migrates version 1 blocks to an independent stacked mobile layout', () => {
    const layout = sanitizePageLayout({
      version: 1,
      sections: [
        {
          id: 'section_1',
          minRows: 6,
          padding: 13,
          backgroundColor: '#ffffff',
          color: '#263238',
          blocks: [
            {
              id: 'heading_1',
              component: 'heading',
              x: 4,
              y: 2,
              w: 12,
              h: 3,
              props: { text: 'Tentang kami', level: 1 },
            },
            {
              id: 'text_1',
              component: 'text',
              x: 3,
              y: 7,
              w: 14,
              h: 2,
              props: { html: '<p>Informasi perusahaan.</p>' },
            },
          ],
        },
      ],
    });

    expect(layout.version).toBe(2);
    expect(layout.sections[0].mobileMinRows).toBe(6);
    expect(layout.sections[0].blocks[0].mobile).toMatchObject({
      x: 0,
      y: 0,
      w: 8,
      h: 3,
    });
    expect(layout.sections[0].blocks[1].mobile).toMatchObject({
      x: 0,
      y: 3,
      w: 8,
      h: 2,
    });
  });

  it('preserves explicitly edited desktop and mobile placements', () => {
    const layout = sanitizePageLayout({
      version: 2,
      sections: [
        {
          id: 'section_1',
          minRows: 8,
          mobileMinRows: 5,
          padding: 26,
          backgroundColor: '#f6f6f4',
          color: '#263238',
          blocks: [
            {
              id: 'text_1',
              component: 'text',
              x: 2,
              y: 3,
              w: 10,
              h: 4,
              zIndex: 2,
              manualHeight: true,
              mobile: {
                x: 1,
                y: 6,
                w: 6,
                h: 3,
                zIndex: 4,
                manualHeight: true,
              },
              props: {
                html: '<p>Konten</p>',
                verticalAlign: 'middle',
              },
            },
          ],
        },
      ],
    });

    expect(layout.sections[0]).toMatchObject({ minRows: 8, mobileMinRows: 5 });
    expect(layout.sections[0].blocks[0]).toMatchObject({
      x: 2,
      y: 3,
      w: 10,
      h: 4,
      zIndex: 2,
      manualHeight: true,
      mobile: {
        x: 1,
        y: 6,
        w: 6,
        h: 3,
        zIndex: 4,
        manualHeight: true,
      },
      props: { verticalAlign: 'middle' },
    });
  });

  it('rejects block placements that exceed the selected grid', () => {
    expect(() =>
      sanitizePageLayout({
        version: 2,
        sections: [
          {
            id: 'section_1',
            minRows: 4,
            padding: 13,
            backgroundColor: '#ffffff',
            color: '#263238',
            blocks: [
              {
                id: 'text_1',
                component: 'text',
                x: 0,
                y: 0,
                w: 24,
                h: 1,
                mobile: {
                  x: 2,
                  y: 0,
                  w: 7,
                  h: 1,
                },
                props: { html: '<p>Konten</p>' },
              },
            ],
          },
        ],
      }),
    ).toThrow(BadRequestException);
  });

  it('persists shared and per-corner radii for buttons and galleries', () => {
    const layout = sanitizePageLayout({
      version: 2,
      sections: [
        {
          id: 'section_1',
          minRows: 6,
          mobileMinRows: 6,
          padding: 13,
          backgroundColor: '#ffffff',
          color: '#263238',
          blocks: [
            {
              id: 'button_1',
              component: 'button',
              x: 0,
              y: 0,
              w: 6,
              h: 2,
              props: {
                label: 'Hubungi kami',
                href: '/kontak',
                borderRadiusMode: 'all',
                borderRadius: 14,
              },
            },
            {
              id: 'gallery_1',
              component: 'gallery',
              x: 0,
              y: 2,
              w: 24,
              h: 4,
              props: {
                mediaIds: [],
                borderRadiusMode: 'custom',
                borderRadius: 8,
                borderRadiusTopLeft: 2,
                borderRadiusTopRight: 4,
                borderRadiusBottomRight: 6,
                borderRadiusBottomLeft: 10,
              },
            },
          ],
        },
      ],
    });

    expect(layout.sections[0].blocks[0].props).toMatchObject({
      borderRadiusMode: 'all',
      borderRadius: 14,
      borderRadiusTopLeft: 14,
      borderRadiusBottomRight: 14,
    });
    expect(layout.sections[0].blocks[1].props).toMatchObject({
      borderRadiusMode: 'custom',
      borderRadiusTopLeft: 2,
      borderRadiusTopRight: 4,
      borderRadiusBottomRight: 6,
      borderRadiusBottomLeft: 10,
    });
  });

  it('rejects invalid border radius values', () => {
    expect(() =>
      sanitizePageLayout({
        version: 2,
        sections: [
          {
            id: 'section_1',
            minRows: 4,
            mobileMinRows: 4,
            padding: 13,
            backgroundColor: '#ffffff',
            color: '#263238',
            blocks: [
              {
                id: 'button_1',
                component: 'button',
                x: 0,
                y: 0,
                w: 6,
                h: 2,
                props: {
                  label: 'Hubungi kami',
                  href: '/kontak',
                  borderRadius: 97,
                },
              },
            ],
          },
        ],
      }),
    ).toThrow(BadRequestException);
  });

  it('persists text inspector design, transforms, and animation settings', () => {
    const layout = sanitizePageLayout({
      version: 2,
      sections: [
        {
          id: 'section_1',
          minRows: 4,
          mobileMinRows: 4,
          padding: 13,
          backgroundColor: '#ffffff',
          color: '#263238',
          blocks: [
            {
              id: 'text_1',
              component: 'text',
              x: 0,
              y: 0,
              w: 12,
              h: 4,
              props: {
                html: '<p>About us</p>',
                backgroundEnabled: true,
                backgroundColor: '#f1f2f1',
                strokeStyle: 'dashed',
                strokeColor: '#263754',
                strokeWidth: 2,
                blendMode: 'multiply',
                blurEnabled: true,
                blurRadius: 3,
                opacity: 85,
                rotation: -8,
                scaleX: 110,
                scaleY: 95,
                offsetX: 12,
                offsetY: -6,
                skewX: 4,
                skewY: -2,
                animation: 'rise',
                animationDuration: 700,
              },
            },
          ],
        },
      ],
    });

    expect(layout.sections[0].blocks[0].props).toMatchObject({
      backgroundEnabled: true,
      backgroundColor: '#f1f2f1',
      strokeStyle: 'dashed',
      strokeColor: '#263754',
      strokeWidth: 2,
      blendMode: 'multiply',
      blurEnabled: true,
      blurRadius: 3,
      opacity: 85,
      rotation: -8,
      scaleX: 110,
      scaleY: 95,
      offsetX: 12,
      offsetY: -6,
      skewX: 4,
      skewY: -2,
      animation: 'rise',
      animationDuration: 700,
    });
  });

  it('persists image inspector design and animation settings', () => {
    const layout = sanitizePageLayout({
      version: 2,
      sections: [
        {
          id: 'section_1',
          minRows: 4,
          mobileMinRows: 4,
          padding: 13,
          backgroundColor: '#ffffff',
          color: '#263238',
          blocks: [
            {
              id: 'image_1',
              component: 'image',
              x: 0,
              y: 0,
              w: 12,
              h: 8,
              props: {
                mediaId: '123e4567-e89b-42d3-a456-426614174000',
                alt: 'Foto kegiatan',
                caption: 'Kegiatan terbaru',
                fit: 'cover',
                imageDisplayMode: 'shape',
                imageShape: 'circle',
                imageAspectRatio: '1:1',
                imageEffect: 'warm',
                overlay: true,
                lightbox: true,
                opacity: 85,
                rotation: -8,
                scale: 110,
                animation: 'rise',
                animationDuration: 700,
                borderRadiusMode: 'all',
                borderRadius: 16,
              },
            },
          ],
        },
      ],
    });

    expect(layout.sections[0].blocks[0].props).toMatchObject({
      imageDisplayMode: 'shape',
      imageShape: 'circle',
      imageAspectRatio: '1:1',
      imageEffect: 'warm',
      overlay: true,
      lightbox: true,
      opacity: 85,
      rotation: -8,
      scale: 110,
      animation: 'rise',
      animationDuration: 700,
      borderRadius: 16,
    });
  });

  it('persists form privacy consent settings and rejects unsafe links', () => {
    const build = (props: Record<string, unknown>) =>
      sanitizePageLayout({
        version: 2,
        sections: [
          {
            id: 'section_1',
            minRows: 4,
            mobileMinRows: 4,
            padding: 13,
            backgroundColor: '#ffffff',
            color: '#263238',
            blocks: [
              {
                id: 'form_1',
                component: 'form',
                x: 0,
                y: 0,
                w: 8,
                h: 6,
                props: {
                  actionUrl: '/kirim',
                  fields: [
                    { name: 'nama', label: 'Nama', type: 'text', required: true },
                  ],
                  ...props,
                },
              },
            ],
          },
        ],
      });

    const layout = build({
      consentEnabled: true,
      consentText: 'Saya setuju data saya diproses.',
      privacyUrl: '/kebijakan-privasi',
    });
    const props = (
      layout.sections[0].blocks[0] as { props: Record<string, unknown> }
    ).props;
    expect(props.consentEnabled).toBe(true);
    expect(props.consentText).toBe('Saya setuju data saya diproses.');
    expect(props.privacyUrl).toBe('/kebijakan-privasi');

    expect(() => build({ privacyUrl: 'javascript:alert(1)' })).toThrow();
    expect(() => build({ privacyUrl: '//evil.example' })).toThrow();
  });

  it('persists button style, layout, transforms, and animation settings', () => {
    const layout = sanitizePageLayout({
      version: 2,
      sections: [
        {
          id: 'section_1',
          minRows: 4,
          mobileMinRows: 4,
          padding: 13,
          backgroundColor: '#ffffff',
          color: '#263238',
          blocks: [
            {
              id: 'button_1',
              component: 'button',
              x: 0,
              y: 0,
              w: 6,
              h: 2,
              props: {
                label: 'Pelajari lebih lanjut',
                href: '/layanan',
                buttonStyle: 'outline',
                buttonLayout: 'fit',
                opacity: 85,
                rotation: -8,
                scaleX: 110,
                scaleY: 95,
                animation: 'rise',
                animationDuration: 700,
                borderRadiusMode: 'all',
                borderRadius: 16,
              },
            },
          ],
        },
      ],
    });

    expect(layout.sections[0].blocks[0].props).toMatchObject({
      label: 'Pelajari lebih lanjut',
      href: '/layanan',
      buttonStyle: 'outline',
      buttonLayout: 'fit',
      opacity: 85,
      rotation: -8,
      scaleX: 110,
      scaleY: 95,
      animation: 'rise',
      animationDuration: 700,
      borderRadius: 16,
    });
  });
});

describe('sanitizePageLayout text typography', () => {
  const layoutWith = (props: Record<string, unknown>) =>
    sanitizePageLayout({
      version: 1,
      sections: [
        {
          id: 'section_1',
          minRows: 6,
          padding: 13,
          backgroundColor: '#ffffff',
          color: '#263238',
          blocks: [
            {
              id: 'text_1',
              component: 'text',
              x: 3,
              y: 1,
              w: 14,
              h: 2,
              props: { html: '<p>Isi</p>', ...props },
            },
          ],
        },
      ],
    });

  it('keeps valid base typography and drops empty values', () => {
    const props = layoutWith({
      fontSize: 28,
      lineHeight: 140,
      letterSpacing: -2,
      fontFamily: 'mono',
    }).sections[0].blocks[0].props;
    expect(props).toMatchObject({
      fontSize: 28,
      lineHeight: 140,
      letterSpacing: -2,
      fontFamily: 'mono',
    });

    const empty = layoutWith({ fontSize: null, fontFamily: '' }).sections[0]
      .blocks[0].props;
    expect(empty).not.toHaveProperty('fontSize');
    expect(empty).not.toHaveProperty('fontFamily');
  });

  it.each([
    { fontSize: 7 },
    { fontSize: 201 },
    { fontSize: 12.5 },
    { lineHeight: 79 },
    { letterSpacing: 51 },
    { fontFamily: 'comic-sans' },
  ])('rejects %j', (props) => {
    expect(() => layoutWith(props)).toThrow(BadRequestException);
  });
});

describe('sanitizePageLayout block entrance animation', () => {
  const layoutWith = (component: string, props: Record<string, unknown>) => ({
    version: 2,
    sections: [
      {
        id: 'motion-section',
        minRows: 4,
        mobileMinRows: 4,
        padding: 13,
        backgroundColor: '#ffffff',
        color: '#263238',
        blocks: [
          { id: 'motion-block', component, x: 0, y: 0, w: 6, h: 2, props },
        ],
      },
    ],
  });

  it('keeps a valid entrance animation on blocks without their own inspector animation', () => {
    const props = sanitizePageLayout(
      layoutWith('line', { animation: 'rise', animationDuration: 900 }),
    ).sections[0].blocks[0].props;
    expect(props.animation).toBe('rise');
    expect(props.animationDuration).toBe(900);
  });

  it('defaults the duration and drops the animation when it is none', () => {
    const rise = sanitizePageLayout(layoutWith('line', { animation: 'zoom' }))
      .sections[0].blocks[0].props;
    expect(rise.animationDuration).toBe(600);
    const none = sanitizePageLayout(layoutWith('line', { animation: 'none' }))
      .sections[0].blocks[0].props;
    expect(none.animation).toBeUndefined();
    expect(none.animationDuration).toBeUndefined();
  });

  it('rejects unknown animations and out-of-range durations', () => {
    expect(() =>
      sanitizePageLayout(layoutWith('line', { animation: 'spin' })),
    ).toThrow(BadRequestException);
    expect(() =>
      sanitizePageLayout(
        layoutWith('line', { animation: 'fade', animationDuration: 99999 }),
      ),
    ).toThrow(BadRequestException);
  });
});
