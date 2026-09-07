export function validateEnv() {
  const wajib = ['DATABASE_URL', 'JWT_SECRET'];
  const hilang = wajib.filter((k) => !process.env[k]);

  if (hilang.length > 0) {
    throw new Error(`Variabel lingkungan belum diisi: ${hilang.join(', ')}`);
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
