import { BadRequestException } from '@nestjs/common';
import { cleanHtml } from '../../common/utils/sanitize.util';
import { sanitizeCompanyHistoryProps } from './company-history.util';
import { sanitizeVisionMissionProps } from './vision-mission.util';

export const PAGE_BLOCK_TYPES = [
  'heading',
  'text',
  'image',
  'split',
  'cta',
  'gallery',
  'spacer',
  'button',
  'video',
  'pdf-viewer',
  'office-locations',
  'form',
  'line',
  'shape',
  'accordion',
  'feature-card',
  'callout',
  'article-feed',
  'company-history',
  'vision-mission',
] as const;

export type PageBlockType = (typeof PAGE_BLOCK_TYPES)[number];

export type PageSectionPadding = 13 | 26 | 39;

export type PersistedCompanyHistoryEntry = Record<string, unknown> & {
  media?: never;
};

export type PersistedPageBlockProps = Record<string, unknown> & {
  media?: never;
  mediaItems?: never;
  entries?: PersistedCompanyHistoryEntry[];
};

export type HydratedPageBlockProps = Record<string, unknown> & {
  media?: PageLayoutMedia | null;
  mediaItems?: PageLayoutMedia[];
  entries?: (Record<string, unknown> & {
    media?: PageLayoutMedia | null;
  })[];
};

export type PageLayoutMedia = {
  id: string;
  filename: string;
  storedName: string;
  alt: string | null;
  width: number | null;
  height: number | null;
};

export type PersistedPageBuilderBlock = {
  id: string;
  component: PageBlockType;
  x: number;
  y: number;
  w: number;
  h: number;
  zIndex: number;
  manualHeight: boolean;
  mobile: {
    x: number;
    y: number;
    w: number;
    h: number;
    zIndex: number;
    manualHeight: boolean;
  };
  props: PersistedPageBlockProps;
};

type PageBuilderBlockInput = Omit<PersistedPageBuilderBlock, "mobile"> & {
  mobile?: PersistedPageBuilderBlock["mobile"];
};

export type PersistedPageLayoutData = {
  version: 2;
  sections: {
    id: string;
    minRows: number;
    mobileMinRows: number;
    padding: PageSectionPadding;
    themeMode: 'auto' | 'manual';
    backgroundColor: string;
    color: string;
    blocks: PersistedPageBuilderBlock[];
  }[];
};

export type HydratedPageBuilderBlock = Omit<
  PersistedPageBuilderBlock,
  "props"
> & { props: HydratedPageBlockProps };

export type HydratedPageLayoutData = {
  version: 2;
  sections: {
    id: string;
    minRows: number;
    mobileMinRows: number;
    padding: PageSectionPadding;
    themeMode: 'auto' | 'manual';
    backgroundColor: string;
    color: string;
    blocks: HydratedPageBuilderBlock[];
  }[];
};

type RecordValue = Record<string, unknown>;

export type PageLayoutSanitizationOptions = {
  restrictExternalFormActions?: boolean;
  allowedExistingFormActions?: ReadonlySet<string>;
};

function asRecord(value: unknown, label: string): RecordValue {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new BadRequestException(`${label} harus berupa objek`);
  }

  return value as RecordValue;
}

function boundedString(
  value: unknown,
  label: string,
  maxLength: number,
  fallback = '',
) {
  if (value === undefined || value === null) return fallback;
  if (typeof value !== 'string' || value.length > maxLength) {
    throw new BadRequestException(`${label} tidak valid`);
  }
  return value;
}

function optionalCoordinate(
  value: unknown,
  label: string,
  min: number,
  max: number,
): number | null {
  if (value === undefined || value === null || (typeof value === 'string' && !value.trim())) {
    return null;
  }
  const parsed = typeof value === 'number'
    ? value
    : typeof value === 'string'
      ? Number(value.trim())
      : NaN;
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new BadRequestException(`${label} tidak valid`);
  }
  return parsed;
}

function integer(value: unknown, label: string, min: number, max: number) {
  if (
    !Number.isInteger(value) ||
    (value as number) < min ||
    (value as number) > max
  ) {
    throw new BadRequestException(`${label} tidak valid`);
  }
  return value as number;
}

function sanitizePlacement(
  value: unknown,
  label: string,
  columns: number,
  fallbackZIndex: number,
  fallbackManualHeight = false,
) {
  const placement = asRecord(value, label);
  const x = integer(placement.x, `${label}: posisi horizontal`, 0, columns - 1);
  const y = integer(placement.y, `${label}: posisi vertikal`, 0, 500);
  const w = integer(placement.w, `${label}: lebar`, 1, columns);
  const h = integer(placement.h, `${label}: tinggi`, 1, 200);
  if (x + w > columns || y + h > 500) {
    throw new BadRequestException(`${label} melewati batas grid`);
  }
  const manualHeight = placement.manualHeight ?? fallbackManualHeight;
  if (typeof manualHeight !== 'boolean') {
    throw new BadRequestException(`${label}: ukuran teks tidak valid`);
  }
  return {
    x,
    y,
    w,
    h,
    zIndex: integer(
      placement.zIndex ?? fallbackZIndex,
      `${label}: layer`,
      0,
      200,
    ),
    manualHeight,
  };
}

function blockId(value: unknown, label: string) {
  const id = boundedString(value, label, 80);
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) {
    throw new BadRequestException(`${label} tidak valid`);
  }
  return id;
}

function mediaId(value: unknown, label: string) {
  const id = boundedString(value, label, 50);
  if (
    id &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      id,
    )
  ) {
    throw new BadRequestException(`${label} tidak valid`);
  }
  return id;
}

function safeHref(value: unknown) {
  const href = boundedString(value, 'Tautan tombol', 500);
  if (
    href &&
    !(href.startsWith('/') && !href.startsWith('//')) &&
    !/^https?:\/\//i.test(href) &&
    !/^(mailto|tel):/i.test(href)
  ) {
    throw new BadRequestException('Tautan tombol tidak valid');
  }
  return href;
}

function safeVideoUrl(value: unknown) {
  const url = boundedString(value, 'Alamat video', 1000);
  if (!url) return url;
  if (/^\/uploads\//i.test(url)) return url;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new BadRequestException('Alamat video tidak valid');
  }
  const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
  const supportedHost = [
    'youtube.com',
    'm.youtube.com',
    'youtu.be',
    'vimeo.com',
  ].includes(host);
  if (
    parsed.protocol !== 'https:' ||
    (!supportedHost && !/\.(mp4|webm)$/i.test(parsed.pathname))
  ) {
    throw new BadRequestException(
      'Video harus berasal dari YouTube, Vimeo, atau berkas MP4/WebM',
    );
  }
  return url;
}

function safeFormAction(
  value: unknown,
  options: PageLayoutSanitizationOptions,
) {
  const action = boundedString(value, 'Alamat tujuan formulir', 1000).trim();
  if (!action) return action;

  if (action.startsWith('/')) {
    if (action.startsWith('//') || action.includes('\\')) {
      throw new BadRequestException('Alamat tujuan formulir tidak valid');
    }
    return action;
  }

  if (!/^https:\/\//i.test(action)) {
    throw new BadRequestException('Alamat tujuan formulir tidak valid');
  }

  let parsed: URL;
  try {
    parsed = new URL(action);
  } catch {
    throw new BadRequestException('Alamat tujuan formulir tidak valid');
  }
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
    throw new BadRequestException('Alamat tujuan formulir tidak valid');
  }

  if (options.restrictExternalFormActions) {
    const allowedOrigins = (process.env.FORM_ALLOWED_ACTION_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
    const explicitlyAllowed = allowedOrigins.includes(parsed.origin);
    const unchangedLegacyAction =
      options.allowedExistingFormActions?.has(action) ?? false;

    if (!explicitlyAllowed && !unchangedLegacyAction) {
      throw new BadRequestException(
        'Tujuan formulir eksternal belum disetujui di FORM_ALLOWED_ACTION_ORIGINS',
      );
    }
  }

  return action;
}

function safePrivacyUrl(value: unknown) {
  const url = boundedString(value, 'Tautan kebijakan privasi', 500).trim();
  if (!url) return url;
  const isPath = url.startsWith('/') && !url.startsWith('//');
  if ((!isPath && !/^https:\/\//i.test(url)) || url.includes('\\')) {
    throw new BadRequestException('Tautan kebijakan privasi tidak valid');
  }
  return url;
}

function safeColor(value: unknown, label: string, fallback: string) {
  const color = boundedString(value, label, 7, fallback);
  if (!/^#[0-9a-f]{6}$/i.test(color)) {
    throw new BadRequestException(`${label} tidak valid`);
  }
  return color;
}

function sanitizeBorderRadius(inputProps: RecordValue) {
  const mode = inputProps.borderRadiusMode ?? 'all';
  if (mode !== 'all' && mode !== 'custom') {
    throw new BadRequestException('Mode radius sudut tidak valid');
  }

  const borderRadius =
    inputProps.borderRadius === undefined
      ? 0
      : integer(inputProps.borderRadius, 'Radius sudut', 0, 96);
  const cornerRadius = (key: string, label: string) =>
    inputProps[key] === undefined
      ? borderRadius
      : integer(inputProps[key], label, 0, 96);

  return {
    borderRadiusMode: mode,
    borderRadius,
    borderRadiusTopLeft: cornerRadius(
      'borderRadiusTopLeft',
      'Radius atas kiri',
    ),
    borderRadiusTopRight: cornerRadius(
      'borderRadiusTopRight',
      'Radius atas kanan',
    ),
    borderRadiusBottomRight: cornerRadius(
      'borderRadiusBottomRight',
      'Radius bawah kanan',
    ),
    borderRadiusBottomLeft: cornerRadius(
      'borderRadiusBottomLeft',
      'Radius bawah kiri',
    ),
  };
}

const TEXT_BLEND_MODES = [
  'normal',
  'multiply',
  'screen',
  'overlay',
  'darken',
  'lighten',
  'color-dodge',
  'color-burn',
  'hard-light',
  'soft-light',
  'difference',
  'exclusion',
  'hue',
  'saturation',
  'color',
  'luminosity',
] as const;

const TEXT_FONT_FAMILIES = ['archivo', 'mono', 'serif'] as const;

// Tipografi dasar blok teks. Semua opsional; yang kosong tidak disimpan sehingga
// tampilan mengikuti ukuran kecil/sedang/besar dan font situs.
function sanitizeTextTypography(inputProps: RecordValue) {
  const result: Record<string, unknown> = {};
  const optionalInteger = (
    key: string,
    label: string,
    min: number,
    max: number,
  ) => {
    const value = inputProps[key];
    if (value === undefined || value === null || value === '') return;
    result[key] = integer(value, label, min, max);
  };
  optionalInteger('fontSize', 'Ukuran font', 8, 200);
  optionalInteger('lineHeight', 'Tinggi baris', 80, 250);
  optionalInteger('letterSpacing', 'Spasi huruf', -10, 50);
  const family = inputProps.fontFamily;
  if (family !== undefined && family !== null && family !== '') {
    if (
      typeof family !== 'string' ||
      !TEXT_FONT_FAMILIES.includes(family as (typeof TEXT_FONT_FAMILIES)[number])
    ) {
      throw new BadRequestException('Font teks tidak valid');
    }
    result.fontFamily = family;
  }
  return result;
}

function sanitizeTextDesign(inputProps: RecordValue) {
  const booleanOption = (key: string, label: string, fallback = false) => {
    const value = inputProps[key];
    if (value === undefined) return fallback;
    if (typeof value !== 'boolean') {
      throw new BadRequestException(`${label} tidak valid`);
    }
    return value;
  };
  const enumOption = <T extends string>(
    key: string,
    label: string,
    options: readonly T[],
    fallback: T,
  ): T => {
    const value = inputProps[key] ?? fallback;
    if (typeof value !== 'string' || !options.includes(value as T)) {
      throw new BadRequestException(`${label} tidak valid`);
    }
    return value as T;
  };
  const numberOption = (
    key: string,
    label: string,
    fallback: number,
    min: number,
    max: number,
  ) =>
    inputProps[key] === undefined
      ? fallback
      : integer(inputProps[key], label, min, max);

  return {
    backgroundEnabled: booleanOption('backgroundEnabled', 'Latar teks'),
    backgroundColor: safeColor(
      inputProps.backgroundColor,
      'Warna latar teks',
      '#ffffff',
    ),
    strokeStyle: enumOption(
      'strokeStyle',
      'Gaya garis teks',
      ['none', 'solid', 'dashed'] as const,
      'none',
    ),
    strokeColor: safeColor(
      inputProps.strokeColor,
      'Warna garis teks',
      '#263238',
    ),
    strokeWidth: numberOption('strokeWidth', 'Lebar garis teks', 1, 0, 20),
    blendMode: enumOption(
      'blendMode',
      'Mode campuran teks',
      TEXT_BLEND_MODES,
      'normal',
    ),
    blurEnabled: booleanOption('blurEnabled', 'Blur teks'),
    blurRadius: numberOption('blurRadius', 'Blur teks', 4, 0, 40),
    opacity: numberOption('opacity', 'Opasitas teks', 100, 0, 100),
    rotation: numberOption('rotation', 'Rotasi teks', 0, -180, 180),
    scaleX: numberOption('scaleX', 'Skala horizontal teks', 100, 25, 200),
    scaleY: numberOption('scaleY', 'Skala vertikal teks', 100, 25, 200),
    offsetX: numberOption('offsetX', 'Offset horizontal teks', 0, -500, 500),
    offsetY: numberOption('offsetY', 'Offset vertikal teks', 0, -500, 500),
    skewX: numberOption('skewX', 'Skew horizontal teks', 0, -80, 80),
    skewY: numberOption('skewY', 'Skew vertikal teks', 0, -80, 80),
    animation: enumOption(
      'animation',
      'Animasi teks',
      ['none', 'fade', 'rise', 'zoom'] as const,
      'none',
    ),
    animationDuration: numberOption(
      'animationDuration',
      'Durasi animasi teks',
      600,
      100,
      3000,
    ),
  };
}

const BLOCK_MOTIONS = ['none', 'fade', 'rise', 'zoom'] as const;
/** Jenis blok yang memvalidasi animasinya sendiri di dalam case masing-masing. */
const BLOCKS_WITH_OWN_MOTION = new Set<string>(['text', 'image', 'button', 'spacer']);

/** Animasi masuk umum untuk blok lain. Hanya disimpan bila bukan "none". */
function sanitizeBlockMotion(inputProps: RecordValue): RecordValue {
  const animation = inputProps.animation ?? 'none';
  if (
    typeof animation !== 'string' ||
    !(BLOCK_MOTIONS as readonly string[]).includes(animation)
  ) {
    throw new BadRequestException('Animasi blok tidak valid');
  }
  if (animation === 'none') return {};
  return {
    animation,
    animationDuration:
      inputProps.animationDuration === undefined
        ? 600
        : integer(inputProps.animationDuration, 'Durasi animasi blok', 100, 3000),
  };
}

function sanitizeBlock(
  value: unknown,
  blockIndex: number,
  options: PageLayoutSanitizationOptions,
): PageBuilderBlockInput {
  const item = asRecord(value, `Blok ${blockIndex + 1}`);
  const component = item.component;
  if (
    typeof component !== 'string' ||
    !PAGE_BLOCK_TYPES.includes(component as PageBlockType)
  ) {
    throw new BadRequestException(
      `Jenis blok ${blockIndex + 1} tidak didukung`,
    );
  }

  const x = integer(item.x, 'Posisi horizontal blok', 0, 23);
  const y = integer(item.y, 'Posisi vertikal blok', 0, 500);
  const w = integer(item.w, 'Lebar blok', 1, 24);
  const h = integer(item.h, 'Tinggi blok', 1, 200);
  if (x + w > 24 || y + h > 500) {
    throw new BadRequestException(
      'Ukuran atau posisi blok melewati batas grid',
    );
  }
  const zIndex = integer(
    item.zIndex ?? blockIndex + 1,
    'Urutan layer blok',
    0,
    200,
  );

  const inputProps = asRecord(
    item.props ?? {},
    `Properti blok ${blockIndex + 1}`,
  );
  const manualHeightValue = item.manualHeight ?? inputProps.manualHeight;
  if (
    manualHeightValue !== undefined &&
    typeof manualHeightValue !== 'boolean'
  ) {
    throw new BadRequestException('Ukuran teks blok tidak valid');
  }
  const manualHeight = manualHeightValue === true;
  const mobile =
    item.mobile == null
      ? undefined
      : sanitizePlacement(
          item.mobile,
          `Layout mobile blok ${blockIndex + 1}`,
          8,
          blockIndex + 1,
          manualHeight,
        );
  let props: RecordValue;

  switch (component as PageBlockType) {
    case 'heading': {
      const level = integer(inputProps.level ?? 2, 'Level judul', 1, 4);
      const align = inputProps.align ?? 'left';
      if (align !== 'left' && align !== 'center' && align !== 'right') {
        throw new BadRequestException('Perataan judul tidak valid');
      }
      props = {
        text: boundedString(inputProps.text, 'Teks judul', 500),
        level,
        align,
        verticalAlign: ['top', 'middle', 'bottom'].includes(
          String(inputProps.verticalAlign),
        )
          ? inputProps.verticalAlign
          : 'top',
      };
      break;
    }
    case 'text': {
      const align = inputProps.align ?? 'left';
      const size = inputProps.size ?? 'medium';
      if (
        typeof align !== 'string' ||
        !['left', 'center', 'right'].includes(align)
      ) {
        throw new BadRequestException('Perataan teks tidak valid');
      }
      if (
        typeof size !== 'string' ||
        !['small', 'medium', 'large'].includes(size)
      ) {
        throw new BadRequestException('Ukuran teks tidak valid');
      }
      props = {
        html: cleanHtml(boundedString(inputProps.html, 'Isi teks', 50000)),
        align,
        size,
        verticalAlign: ['top', 'middle', 'bottom'].includes(
          String(inputProps.verticalAlign),
        )
          ? inputProps.verticalAlign
          : 'top',
        pinned: inputProps.pinned === true,
        manualHeight,
        ...sanitizeTextTypography(inputProps),
        ...sanitizeTextDesign(inputProps),
      };
      break;
    }
    case 'image': {
      const fit = inputProps.fit === 'contain' ? 'contain' : 'cover';
      const imageDisplayMode =
        inputProps.imageDisplayMode ?? (fit === 'contain' ? 'fit' : 'fill');
      const imageShape =
        inputProps.imageShape ??
        (imageDisplayMode === 'shape' ? 'rectangle' : 'circle');
      const imageAspectRatio = inputProps.imageAspectRatio ?? '1:1';
      const imageEffect = inputProps.imageEffect ?? 'none';
      const animation = inputProps.animation ?? 'none';
      if (
        typeof imageDisplayMode !== 'string' ||
        !['fit', 'fill', 'shape'].includes(imageDisplayMode)
      ) {
        throw new BadRequestException('Mode gambar tidak valid');
      }
      if (
        typeof imageShape !== 'string' ||
        ![
          'rectangle',
          'circle',
          'diamond',
          'quarter',
          'plus',
          'flower',
          'burst',
          'triangle',
          'steps',
          'octagon',
          'cross',
          'squircle',
          'bowtie',
        ].includes(imageShape)
      ) {
        throw new BadRequestException('Bentuk gambar tidak valid');
      }
      if (
        typeof imageAspectRatio !== 'string' ||
        !['1:1', '2:3', '3:2'].includes(imageAspectRatio)
      ) {
        throw new BadRequestException('Rasio gambar tidak valid');
      }
      if (
        typeof imageEffect !== 'string' ||
        !['none', 'grayscale', 'warm', 'contrast'].includes(imageEffect)
      ) {
        throw new BadRequestException('Efek gambar tidak valid');
      }
      if (
        typeof animation !== 'string' ||
        !['none', 'fade', 'rise', 'zoom'].includes(animation)
      ) {
        throw new BadRequestException('Animasi gambar tidak valid');
      }
      for (const key of ['overlay', 'lightbox']) {
        if (
          inputProps[key] !== undefined &&
          typeof inputProps[key] !== 'boolean'
        ) {
          throw new BadRequestException(`Pengaturan ${key} tidak valid`);
        }
      }
      props = {
        mediaId: mediaId(inputProps.mediaId, 'Gambar'),
        alt: boundedString(inputProps.alt, 'Alt gambar', 300),
        caption: boundedString(inputProps.caption, 'Keterangan gambar', 500),
        fit: imageDisplayMode === 'fit' ? 'contain' : 'cover',
        imageDisplayMode,
        imageShape,
        imageAspectRatio,
        imageEffect,
        overlay: inputProps.overlay === true,
        lightbox: inputProps.lightbox === true,
        opacity:
          inputProps.opacity === undefined
            ? 100
            : integer(inputProps.opacity, 'Opasitas gambar', 0, 100),
        rotation:
          inputProps.rotation === undefined
            ? 0
            : integer(inputProps.rotation, 'Rotasi gambar', -180, 180),
        scale:
          inputProps.scale === undefined
            ? 100
            : integer(inputProps.scale, 'Skala gambar', 25, 200),
        animation,
        animationDuration:
          inputProps.animationDuration === undefined
            ? 600
            : integer(
                inputProps.animationDuration,
                'Durasi animasi gambar',
                100,
                3000,
              ),
        ...sanitizeBorderRadius(inputProps),
      };
      break;
    }
    case 'split': {
      const side = inputProps.imageSide ?? 'left';
      if (side !== 'left' && side !== 'right') {
        throw new BadRequestException('Posisi gambar tidak valid');
      }
      props = {
        mediaId: mediaId(inputProps.mediaId, 'Gambar'),
        html: cleanHtml(boundedString(inputProps.html, 'Isi teks', 50000)),
        imageSide: side,
      };
      break;
    }
    case 'cta':
      props = {
        label: boundedString(inputProps.label, 'Label tombol', 100),
        href: safeHref(inputProps.href),
        description: boundedString(
          inputProps.description,
          'Deskripsi tombol',
          1000,
        ),
      };
      break;
    case 'button': {
      const buttonStyle = inputProps.buttonStyle ?? 'primary';
      const buttonLayout = inputProps.buttonLayout ?? 'fill';
      const animation = inputProps.animation ?? 'none';
      if (
        typeof buttonStyle !== 'string' ||
        !['primary', 'secondary', 'outline', 'text'].includes(buttonStyle)
      ) {
        throw new BadRequestException('Gaya tombol tidak valid');
      }
      if (
        typeof buttonLayout !== 'string' ||
        !['fit', 'fill'].includes(buttonLayout)
      ) {
        throw new BadRequestException('Layout tombol tidak valid');
      }
      if (
        typeof animation !== 'string' ||
        !['none', 'fade', 'rise', 'zoom'].includes(animation)
      ) {
        throw new BadRequestException('Animasi tombol tidak valid');
      }
      props = {
        label: boundedString(inputProps.label, 'Label tombol', 100),
        href: safeHref(inputProps.href),
        buttonStyle,
        buttonLayout,
        fontSize:
          inputProps.fontSize === undefined
            ? 12
            : integer(inputProps.fontSize, 'Ukuran font tombol', 8, 48),
        opacity:
          inputProps.opacity === undefined
            ? 100
            : integer(inputProps.opacity, 'Opasitas tombol', 0, 100),
        rotation:
          inputProps.rotation === undefined
            ? 0
            : integer(inputProps.rotation, 'Rotasi tombol', -180, 180),
        scaleX:
          inputProps.scaleX === undefined
            ? 100
            : integer(inputProps.scaleX, 'Skala horizontal tombol', 25, 200),
        scaleY:
          inputProps.scaleY === undefined
            ? 100
            : integer(inputProps.scaleY, 'Skala vertikal tombol', 25, 200),
        animation,
        animationDuration:
          inputProps.animationDuration === undefined
            ? 600
            : integer(
                inputProps.animationDuration,
                'Durasi animasi tombol',
                100,
                3000,
              ),
        ...sanitizeBorderRadius(inputProps),
      };
      break;
    }
    case 'video':
      props = {
        url: safeVideoUrl(inputProps.url),
        ...sanitizeBorderRadius(inputProps),
      };
      break;
    case 'pdf-viewer': {
      const assetId = boundedString(inputProps.assetId, 'Berkas PDF', 36);
      if (
        assetId &&
        !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          assetId,
        )
      ) {
        throw new BadRequestException('Berkas PDF tidak valid');
      }
      props = {
        title: boundedString(inputProps.title, 'Judul PDF', 180),
        assetId,
        filename: boundedString(inputProps.filename, 'Nama berkas PDF', 255),
        orientation:
          inputProps.orientation === 'landscape' ? 'landscape' : 'portrait',
      };
      break;
    }
    case 'office-locations': {
      const locations = inputProps.locations ?? [];
      if (!Array.isArray(locations) || locations.length > 5) {
        throw new BadRequestException('Daftar kantor maksimal 5 lokasi');
      }
      props = {
        title: boundedString(inputProps.title, 'Judul jaringan kantor', 120),
        description: boundedString(
          inputProps.description,
          'Deskripsi jaringan kantor',
          500,
        ),
        locations: locations.map((locationValue, index) => {
          const location = asRecord(locationValue, `Kantor ${index + 1}`);
          const id =
            location.id === undefined || location.id === null || location.id === ''
              ? `office-${index + 1}`
              : blockId(location.id, `ID kantor ${index + 1}`);
          const whatsapp = boundedString(
            location.whatsapp,
            `WhatsApp kantor ${index + 1}`,
            30,
          );
          const whatsappDigits = whatsapp.replace(/\D/g, '');
          if (
            whatsapp &&
            (!/^\+?[\d\s()-]+$/.test(whatsapp) ||
              whatsappDigits.length < 8 ||
              whatsappDigits.length > 20)
          ) {
            throw new BadRequestException(
              `Nomor WhatsApp kantor ${index + 1} tidak valid`,
            );
          }
          const latitude = optionalCoordinate(
            location.latitude,
            `Latitude kantor ${index + 1}`,
            -90,
            90,
          );
          const longitude = optionalCoordinate(
            location.longitude,
            `Longitude kantor ${index + 1}`,
            -180,
            180,
          );
          return {
            id,
            name: boundedString(location.name, 'Nama kantor', 100),
            address: boundedString(location.address, 'Alamat kantor', 600),
            latitude,
            longitude,
            hours: boundedString(location.hours, 'Jam layanan kantor', 160),
            whatsapp: whatsappDigits,
          };
        }),
      };
      break;
    }
    case 'form': {
      const fields = inputProps.fields ?? [];
      if (!Array.isArray(fields) || fields.length > 12) {
        throw new BadRequestException('Daftar kolom form tidak valid');
      }
      props = {
        actionUrl: safeFormAction(inputProps.actionUrl, options),
        submitLabel: boundedString(
          inputProps.submitLabel,
          'Label tombol form',
          60,
          'Kirim',
        ),
        consentEnabled: inputProps.consentEnabled === true,
        consentText: boundedString(
          inputProps.consentText,
          'Teks persetujuan form',
          200,
        ),
        privacyUrl: safePrivacyUrl(inputProps.privacyUrl),
        fields: fields.map((fieldValue, index) => {
          const field = asRecord(fieldValue, `Kolom form ${index + 1}`);
          const name = boundedString(field.name, 'Nama kolom form', 50);
          const type = field.type ?? 'text';
          if (!/^[a-zA-Z][a-zA-Z0-9_-]*$/.test(name)) {
            throw new BadRequestException(
              `Nama kolom form ${index + 1} tidak valid`,
            );
          }
          if (
            typeof type !== 'string' ||
            !['text', 'email', 'tel', 'textarea'].includes(type)
          ) {
            throw new BadRequestException(
              `Jenis kolom form ${index + 1} tidak valid`,
            );
          }
          return {
            name,
            label: boundedString(field.label, 'Label kolom form', 80),
            type,
            required: field.required === true,
          };
        }),
      };
      break;
    }
    case 'line':
      props = { style: inputProps.style === 'dashed' ? 'dashed' : 'solid' };
      break;
    case 'shape': {
      const shape = inputProps.shape ?? 'rectangle';
      if (
        typeof shape !== 'string' ||
        !['rectangle', 'circle', 'pill'].includes(shape)
      ) {
        throw new BadRequestException('Jenis bentuk tidak valid');
      }
      props = {
        shape,
        fill: safeColor(inputProps.fill, 'Warna bentuk', '#dce4e8'),
      };
      break;
    }
    case 'accordion': {
      const items = inputProps.items ?? [];
      if (!Array.isArray(items) || items.length > 30) {
        throw new BadRequestException('Daftar pertanyaan tidak valid');
      }
      const mode = inputProps.mode ?? 'single';
      const style = inputProps.style ?? 'bordered';
      if (!['single', 'multiple'].includes(String(mode))) {
        throw new BadRequestException('Mode accordion tidak valid');
      }
      if (!['bordered', 'card'].includes(String(style))) {
        throw new BadRequestException('Gaya accordion tidak valid');
      }
      props = {
        title: boundedString(inputProps.title, 'Judul accordion', 160),
        mode,
        style,
        items: items.map((itemValue, index) => {
          const item = asRecord(itemValue, `Pertanyaan ${index + 1}`);
          const itemId =
            item.id === undefined || item.id === null || item.id === ''
              ? `faq-${index + 1}`
              : boundedString(item.id, `ID pertanyaan ${index + 1}`, 80);
          if (!/^[a-zA-Z0-9_-]+$/.test(itemId)) {
            throw new BadRequestException(
              `ID pertanyaan ${index + 1} tidak valid`,
            );
          }
          return {
            id: itemId,
            question: boundedString(item.question, 'Pertanyaan', 300),
            answer: cleanHtml(boundedString(item.answer, 'Jawaban', 10000)),
          };
        }),
      };
      break;
    }
    case 'feature-card': {
      const elevation = inputProps.elevation ?? 'subtle';
      const icon = inputProps.icon ?? 'shield-check';
      const allowedIcons = [
        'shield-check', 'wallet', 'landmark', 'badge-check', 'clock',
        'handshake', 'chart-no-axes-column-increasing', 'file-check',
        'piggy-bank', 'circle-help', 'star', 'heart-handshake',
      ];
      if (!allowedIcons.includes(String(icon))) {
        throw new BadRequestException('Ikon kartu fitur tidak valid');
      }
      if (!['none', 'subtle', 'raised'].includes(String(elevation))) {
        throw new BadRequestException('Elevasi kartu tidak valid');
      }
      props = {
        icon,
        mediaId: mediaId(inputProps.mediaId, 'Gambar kartu'),
        badge: boundedString(inputProps.badge, 'Badge kartu', 60),
        title: boundedString(inputProps.title, 'Judul kartu fitur', 180),
        description: cleanHtml(
          boundedString(inputProps.description, 'Deskripsi kartu fitur', 4000),
        ),
        href: safeHref(inputProps.href),
        ctaLabel: boundedString(inputProps.ctaLabel, 'Label tindakan kartu', 80),
        elevation,
      };
      break;
    }
    case 'callout': {
      const variant = inputProps.variant ?? 'info';
      const icon = inputProps.icon ?? 'info';
      const allowedIcons = [
        'info', 'triangle-alert', 'circle-check', 'megaphone', 'bell',
      ];
      if (!['info', 'warning', 'success', 'promo'].includes(String(variant))) {
        throw new BadRequestException('Varian callout tidak valid');
      }
      if (!allowedIcons.includes(String(icon))) {
        throw new BadRequestException('Ikon callout tidak valid');
      }
      props = {
        variant,
        icon,
        title: boundedString(inputProps.title, 'Judul callout', 180),
        message: cleanHtml(boundedString(inputProps.message, 'Pesan callout', 4000)),
        href: safeHref(inputProps.href),
        actionLabel: boundedString(inputProps.actionLabel, 'Label tindakan callout', 80),
      };
      break;
    }
    case 'article-feed': {
      const categorySlug = boundedString(
        inputProps.categorySlug,
        'Kategori artikel',
        100,
      );
      if (
        categorySlug &&
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(categorySlug)
      ) {
        throw new BadRequestException('Slug kategori artikel tidak valid');
      }
      props = {
        categorySlug,
        title: boundedString(inputProps.title, 'Judul daftar artikel', 160),
        description: boundedString(
          inputProps.description,
          'Deskripsi daftar artikel',
          500,
        ),
      };
      break;
    }
    case 'company-history': {
      props = sanitizeCompanyHistoryProps(inputProps);
      break;
    }
    case 'vision-mission': {
      props = sanitizeVisionMissionProps(inputProps);
      break;
    }
    case 'gallery': {
      const imageIds = inputProps.mediaIds ?? [];
      if (!Array.isArray(imageIds) || imageIds.length > 50) {
        throw new BadRequestException('Daftar gambar galeri tidak valid');
      }
      props = {
        mediaIds: imageIds.map((id, index) =>
          mediaId(id, `Gambar galeri ${index + 1}`),
        ),
        ...sanitizeBorderRadius(inputProps),
      };
      break;
    }
    case 'spacer':
      props = {};
      break;
  }

  if (!BLOCKS_WITH_OWN_MOTION.has(component)) {
    props = { ...props, ...sanitizeBlockMotion(inputProps) };
  }

  return {
    id: blockId(item.id, `ID blok ${blockIndex + 1}`),
    component: component as PageBlockType,
    x,
    y,
    w,
    h,
    zIndex,
    manualHeight,
    ...(mobile ? { mobile } : {}),
    props: props as PersistedPageBlockProps,
  };
}

export function sanitizePageLayout(
  value: unknown,
  options: PageLayoutSanitizationOptions = {},
): PersistedPageLayoutData {
  const input = asRecord(value, 'Layout halaman');
  if (
    (input.version !== 1 && input.version !== 2) ||
    !Array.isArray(input.sections) ||
    input.sections.length > 40
  ) {
    throw new BadRequestException(
      'Versi atau daftar section halaman tidak valid',
    );
  }

  const sections = input.sections as unknown[];
  const totalBlocks = sections.reduce<number>((total, sectionValue) => {
    const section = asRecord(sectionValue, 'Section halaman');
    return total + (Array.isArray(section.blocks) ? section.blocks.length : 0);
  }, 0);
  if (totalBlocks > 200) {
    throw new BadRequestException(
      'Halaman tidak dapat memuat lebih dari 200 blok',
    );
  }

  return {
    version: 2,
    sections: sections.map((value, sectionIndex) => {
      const section = asRecord(value, `Section ${sectionIndex + 1}`);
      if (!Array.isArray(section.blocks) || section.blocks.length > 100) {
        throw new BadRequestException(
          `Daftar blok section ${sectionIndex + 1} tidak valid`,
        );
      }
      const minRows = integer(
        section.minRows ?? 4,
        'Tinggi minimum section',
        1,
        200,
      );
      const blocks = section.blocks.map((block, blockIndex) =>
        sanitizeBlock(block, blockIndex, options),
      );
      const orderedBlocks = blocks
        .slice()
        .sort((a, b) => a.y - b.y || a.x - b.x);
      let nextMobileRow = 0;
      const mobileById = new Map<
        string,
        PersistedPageBuilderBlock['mobile']
      >();

      for (const [blockIndex, block] of orderedBlocks.entries()) {
        const mobile = block.mobile ?? {
          x: 0,
          y: Math.min(nextMobileRow, 500 - Math.min(200, block.h)),
          w: Math.max(1, Math.min(8, block.w)),
          h: Math.min(200, block.h),
          zIndex: blockIndex + 1,
          manualHeight: block.manualHeight,
        };
        if (mobile.y + mobile.h > 500) {
          throw new BadRequestException('Layout mobile melewati batas grid');
        }
        mobileById.set(block.id, mobile);
        nextMobileRow = Math.max(nextMobileRow, mobile.y + mobile.h);
      }

      const backgroundColor = safeColor(
        section.backgroundColor,
        'Latar section',
        '#ffffff',
      );
      const color = safeColor(section.color, 'Warna teks section', '#263238');
      const themeMode =
        section.themeMode === undefined
          ? backgroundColor.toLowerCase() === '#ffffff' &&
            color.toLowerCase() === '#263238'
            ? 'auto'
            : 'manual'
          : section.themeMode;
      if (themeMode !== 'auto' && themeMode !== 'manual') {
        throw new BadRequestException('Mode tema section tidak valid');
      }

      return {
        id: blockId(section.id, `ID section ${sectionIndex + 1}`),
        minRows,
        mobileMinRows: integer(
          section.mobileMinRows ?? minRows,
          'Tinggi minimum section mobile',
          1,
          200,
        ),
        padding:
          section.padding === 13 ||
          section.padding === 26 ||
          section.padding === 39
            ? section.padding
            : 13,
        themeMode,
        backgroundColor,
        color,
        blocks: blocks.map((block) => ({
          ...block,
          mobile: mobileById.get(block.id)!,
        })) as PersistedPageBuilderBlock[],
      };
    }),
  };
}

export function collectExistingFormActions(value: unknown) {
  const actions = new Set<string>();
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return actions;
  }

  const sections = (value as RecordValue).sections;
  if (!Array.isArray(sections)) return actions;

  for (const section of sections) {
    if (!section || typeof section !== 'object' || Array.isArray(section)) {
      continue;
    }
    const blocks = (section as RecordValue).blocks;
    if (!Array.isArray(blocks)) continue;

    for (const block of blocks) {
      if (!block || typeof block !== 'object' || Array.isArray(block)) continue;
      const record = block as RecordValue;
      if (record.component !== 'form') continue;
      const props = record.props;
      if (!props || typeof props !== 'object' || Array.isArray(props)) continue;
      const actionUrl = (props as RecordValue).actionUrl;
      if (typeof actionUrl === 'string' && actionUrl.trim()) {
        actions.add(actionUrl.trim());
      }
    }
  }

  return actions;
}
