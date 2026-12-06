import { periksaKalkulator, type KalkulatorInput } from './product-calc.rules';

const kredit: KalkulatorInput = {
  categoryType: 'KREDIT',
  calcMethod: 'KREDIT_FLAT',
  rateUnit: 'PER_BULAN',
  interestRate: '0.85',
  minimumAmount: '5000000',
  amountMax: '100000000',
  tenorMonthsMin: 6,
  tenorMonthsMax: 60,
};

describe('periksaKalkulator', () => {
  it('produk tanpa metode hitung selalu lolos', () => {
    expect(periksaKalkulator({ categoryType: null })).toEqual([]);
    expect(
      periksaKalkulator({ categoryType: 'KREDIT', rateUnit: null }),
    ).toEqual([]);
  });

  it('menerima kredit yang lengkap', () => {
    expect(periksaKalkulator(kredit)).toEqual([]);
    expect(
      periksaKalkulator({ ...kredit, calcMethod: 'KREDIT_FLAT_ANUITAS' }),
    ).toEqual([]);
  });

  it('menolak metode yang tidak cocok dengan kategori', () => {
    expect(
      periksaKalkulator({ ...kredit, calcMethod: 'DEPOSITO_SEDERHANA' }),
    ).toContain('Metode hitung tidak sesuai dengan kategori produk');
    expect(periksaKalkulator({ ...kredit, categoryType: null })[0]).toMatch(
      /hanya tersedia/,
    );
  });

  it('menyebut field kredit yang kurang', () => {
    const g = periksaKalkulator({
      categoryType: 'KREDIT',
      calcMethod: 'KREDIT_ANUITAS',
    });
    expect(g).toEqual(
      expect.arrayContaining([
        'Satuan bunga wajib diisi',
        'Suku bunga atau tabel bunga wajib diisi',
        'Plafon minimum wajib diisi',
        'Plafon maksimum wajib diisi',
        'Tenor minimum dan maksimum wajib diisi',
      ]),
    );
  });

  it('plafon maksimum tidak boleh di bawah minimum, nilai awal harus dalam batas', () => {
    expect(periksaKalkulator({ ...kredit, amountMax: '1000000' })).toContain(
      'Plafon maksimum tidak boleh lebih kecil dari plafon minimum',
    );
    expect(
      periksaKalkulator({ ...kredit, amountDefault: '200000000' }),
    ).toContain(
      'Nilai awal nominal harus berada di antara batas minimum dan maksimum',
    );
  });

  it('tenor minimum tidak boleh melebihi maksimum', () => {
    expect(periksaKalkulator({ ...kredit, tenorMonthsMin: 61 })).toContain(
      'Tenor minimum tidak boleh lebih besar dari tenor maksimum',
    );
  });

  it('tabungan dan deposito harus per tahun', () => {
    const tabungan: KalkulatorInput = {
      categoryType: 'TABUNGAN',
      calcMethod: 'TABUNGAN_MAJEMUK',
      rateUnit: 'PER_BULAN',
      interestRate: '4',
      minimumAmount: '50000',
      tenorMonthsMin: 1,
      tenorMonthsMax: 120,
    };
    expect(periksaKalkulator(tabungan)).toContain(
      'Bunga tabungan dan deposito dinyatakan per tahun',
    );
    expect(periksaKalkulator({ ...tabungan, rateUnit: 'PER_TAHUN' })).toEqual(
      [],
    );
  });

  it('tabel bunga saldo: berurutan, tidak tumpang tindih, hanya terakhir tanpa batas atas', () => {
    const dasar: KalkulatorInput = {
      categoryType: 'TABUNGAN',
      calcMethod: 'TABUNGAN_MAJEMUK',
      rateUnit: 'PER_TAHUN',
      rateKind: 'SALDO',
      minimumAmount: '500000',
      tenorMonthsMin: 1,
      tenorMonthsMax: 120,
    };
    const ok = [
      { fromValue: '0', toValue: '500000000', rate: '3.5' },
      { fromValue: '500000000', toValue: null, rate: '5' },
    ];
    expect(periksaKalkulator({ ...dasar, rates: ok })).toEqual([]);
    expect(
      periksaKalkulator({
        ...dasar,
        rates: [
          { fromValue: '0', toValue: '600000000', rate: '3.5' },
          { fromValue: '500000000', toValue: null, rate: '5' },
        ],
      }),
    ).toContain(
      'Rentang saldo pada tabel bunga tidak boleh saling tumpang tindih',
    );
    expect(
      periksaKalkulator({
        ...dasar,
        rates: [
          { fromValue: '0', toValue: null, rate: '3.5' },
          { fromValue: '500000000', toValue: null, rate: '5' },
        ],
      }),
    ).toContain('Hanya baris terakhir tabel bunga yang boleh tanpa batas atas');
    expect(
      periksaKalkulator({ ...dasar, rateKind: 'TENOR', rates: ok }),
    ).toContain('Tabel bunga tabungan disusun menurut saldo');
  });

  it('deposito per tenor tidak butuh rentang tenor terpisah, dan tenor tidak boleh ganda', () => {
    const dep: KalkulatorInput = {
      categoryType: 'DEPOSITO',
      calcMethod: 'DEPOSITO_SEDERHANA',
      rateUnit: 'PER_TAHUN',
      rateKind: 'TENOR',
      minimumAmount: '1000000',
      rates: [
        { fromValue: '1', rate: '5' },
        { fromValue: '3', rate: '5.5' },
        { fromValue: '12', rate: '6' },
      ],
    };
    expect(periksaKalkulator(dep)).toEqual([]);
    expect(
      periksaKalkulator({
        ...dep,
        rates: [...dep.rates!, { fromValue: '3', rate: '6' }],
      }),
    ).toContain('Tenor pada tabel bunga tidak boleh sama');
    expect(
      periksaKalkulator({ ...dep, rates: [{ fromValue: '1.5', rate: '5' }] }),
    ).toContain('Tenor pada tabel bunga harus bilangan bulat bulan, minimal 1');
  });

  it('pajak, provisi, dan asuransi dibatasi 0 sampai 100 persen', () => {
    expect(periksaKalkulator({ ...kredit, provisionRate: '101' })).toContain(
      'Provisi harus antara 0 dan 100 persen',
    );
    expect(
      periksaKalkulator({
        ...kredit,
        insuranceRate: '1.5',
        provisionRate: '1',
      }),
    ).toEqual([]);
  });
});
