import sanitizeHtml from 'sanitize-html';

export function cleanHtml(dirty: string): string {
  return sanitizeHtml(dirty, {
    allowedTags: [
      'p',
      'br',
      'hr',
      'div',
      'span',
      'strong',
      'b',
      'em',
      'i',
      'u',
      's',
      'mark',
      'sub',
      'sup',
      'h1',
      'h2',
      'h3',
      'h4',
      'ul',
      'ol',
      'li',
      'blockquote',
      'pre',
      'code',
      'a',
      'img',
      'figure',
      'figcaption',
      'table',
      'thead',
      'tbody',
      'tr',
      'th',
      'td',
      'colgroup',
      'col',
    ],

    allowedAttributes: {
      a: ['href', 'target', 'rel', 'title'],
      img: ['src', 'alt', 'width', 'height', 'title', 'style'],
      td: ['colspan', 'rowspan', 'style'],
      th: ['colspan', 'rowspan', 'style'],
      col: ['style'],
      p: ['style'],
      h1: ['style'],
      h2: ['style'],
      h3: ['style'],
      h4: ['style'],
      span: ['style'],
      mark: ['style'],
      pre: ['class'],
      code: ['class'],
      '*': ['class'],
    },

    // Hanya properti CSS ini yang lolos, dengan nilai yang dibatasi pola
    allowedStyles: {
      '*': {
        'text-align': [/^(left|right|center|justify)$/],
        color: [
          /^#[0-9a-fA-F]{3,6}$/,
          /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/,
        ],
        'background-color': [
          /^#[0-9a-fA-F]{3,6}$/,
          /^rgb\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*\)$/,
        ],
        width: [/^\d+(\.\d+)?(px|%)$/],
        'font-size': [/^\d{1,3}(\.\d{1,2})?px$/],
        'letter-spacing': [/^-?\d{1,2}(\.\d{1,3})?(em|px)$/],
        'font-family': [
          /^(Archivo, sans-serif|"DM Mono", monospace|Georgia, serif)$/,
        ],
      },
    },

    allowedSchemes: ['http', 'https', 'mailto', 'tel'],
    allowedSchemesByTag: { img: ['http', 'https', 'data'] },

    // Tautan keluar dibuka di tab baru dengan pengaman
    transformTags: {
      a: (tagName, attribs) => {
        const href = attribs.href ?? '';
        const eksternal = /^(https?:)?\/\//i.test(href);
        const membukaTabBaru = eksternal || attribs.target === '_blank';

        return {
          tagName,
          attribs: membukaTabBaru
            ? {
                ...attribs,
                ...(eksternal ? { target: '_blank' } : {}),
                rel: 'noopener noreferrer',
              }
            : attribs,
        };
      },
    },
  });
}
