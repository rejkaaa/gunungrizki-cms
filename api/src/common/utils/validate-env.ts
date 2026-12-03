export function validateEnv() {
  const wajib = ['DATABASE_URL', 'JWT_SECRET'];
  const hilang = wajib.filter((key) => !process.env[key]);
  const sameSite = (process.env.AUTH_COOKIE_SAME_SITE ?? 'lax').toLowerCase();

  if (hilang.length > 0) {
    throw new Error(`Variabel lingkungan belum diisi: ${hilang.join(', ')}`);
  }

  if (!['lax', 'strict', 'none'].includes(sameSite)) {
    throw new Error(
      'AUTH_COOKIE_SAME_SITE harus bernilai lax, strict, atau none',
    );
  }

  const formActionOrigins = (process.env.FORM_ALLOWED_ACTION_ORIGINS ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  for (const origin of formActionOrigins) {
    try {
      const parsed = new URL(origin);
      if (parsed.protocol !== 'https:' || parsed.origin !== origin) {
        throw new Error();
      }
    } catch {
      throw new Error(
        'FORM_ALLOWED_ACTION_ORIGINS hanya boleh berisi origin HTTPS tanpa path',
      );
    }
  }

  if (process.env.NODE_ENV === 'production') {
    if ((process.env.JWT_SECRET ?? '').length < 32) {
      throw new Error('JWT_SECRET terlalu pendek untuk produksi');
    }

    if (process.env.DATABASE_URL?.includes('cmspassword')) {
      throw new Error('Ganti kata sandi database bawaan sebelum produksi');
    }

    if (!process.env.CORS_ORIGINS) {
      throw new Error('CORS_ORIGINS harus diisi di produksi');
    }
  }
}
