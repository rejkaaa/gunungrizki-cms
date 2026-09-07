/**
 * Seed 15 artikel contoh, status PUBLISHED.
 *
 * Taruh file ini di: api/prisma/seed-artikel.ts
 * Jalankan dari folder `api`:
 *
 *   npx ts-node prisma/seed-artikel.ts
 *
 * Kalau ts-node belum terpasang:
 *
 *   npm install -D ts-node
 *
 * Aman dijalankan berkali-kali — kalau slug sudah ada, artikel itu dilewati,
 * bukan dibuat dobel atau menimpa yang sudah ada.
 */

import { PrismaClient, PostStatus } from '@prisma/client';

const prisma = new PrismaClient();

// Sesuaikan dengan util slug asli di api/src/common/utils/slug.util.ts
// kalau formatnya berbeda dari ini.
function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

type ArtikelSeed = {
  title: string;
  excerpt: string;
  content: string;
};

const artikelList: ArtikelSeed[] = [
  {
    title: 'Mengenal Tabungan Rencana: Cara Mudah Menabung untuk Masa Depan',
    excerpt:
      'Tabungan rencana membantu Anda menyisihkan dana secara rutin dengan setoran bulanan yang terjadwal.',
    content: `<p>Tabungan rencana adalah produk simpanan yang dirancang untuk membantu nasabah mencapai tujuan keuangan tertentu, seperti biaya pendidikan anak, dana pernikahan, atau persiapan pensiun. Berbeda dengan tabungan biasa, tabungan rencana mewajibkan setoran rutin setiap bulan dalam jangka waktu yang telah disepakati di awal.</p><p>Keunggulan utama tabungan rencana adalah disiplin menabung yang terbentuk secara otomatis. Nasabah tidak perlu khawatir lupa menyisihkan dana, karena setoran biasanya didebet otomatis dari rekening utama pada tanggal yang ditentukan.</p><p>Selain itu, suku bunga tabungan rencana umumnya lebih kompetitif dibandingkan tabungan reguler, sehingga dana yang terkumpul dapat berkembang lebih optimal seiring waktu.</p>`,
  },
  {
    title: 'Deposito vs Tabungan: Mana yang Cocok untuk Kebutuhan Anda?',
    excerpt:
      'Memahami perbedaan mendasar antara deposito dan tabungan membantu Anda menentukan produk simpanan yang tepat.',
    content: `<p>Deposito dan tabungan sama-sama merupakan produk simpanan bank, namun keduanya memiliki karakteristik yang berbeda. Tabungan menawarkan fleksibilitas penarikan dana kapan saja, sementara deposito mengunci dana Anda dalam jangka waktu tertentu — mulai dari satu bulan hingga dua belas bulan.</p><p>Sebagai kompensasi atas keterbatasan akses tersebut, deposito umumnya menawarkan suku bunga yang lebih tinggi dibandingkan tabungan. Ini menjadikan deposito pilihan yang tepat bagi dana yang tidak akan digunakan dalam waktu dekat.</p><p>Sebaliknya, tabungan lebih cocok untuk kebutuhan sehari-hari atau dana darurat yang sewaktu-waktu perlu diakses dengan cepat.</p>`,
  },
  {
    title: '5 Tips Mengelola Keuangan Keluarga di Tengah Kenaikan Harga',
    excerpt:
      'Perencanaan anggaran yang cermat membantu keluarga tetap stabil secara finansial meski harga kebutuhan naik.',
    content: `<p>Kenaikan harga kebutuhan pokok sering kali menjadi tantangan bagi pengelolaan keuangan keluarga. Langkah pertama yang bisa dilakukan adalah mencatat seluruh pemasukan dan pengeluaran secara rutin, sehingga arus kas rumah tangga dapat dipantau dengan jelas.</p><p>Kedua, prioritaskan kebutuhan pokok dibandingkan keinginan konsumtif. Ketiga, sisihkan dana darurat minimal tiga kali pengeluaran bulanan untuk mengantisipasi situasi tak terduga.</p><p>Keempat, manfaatkan produk tabungan berbunga untuk dana yang tidak segera dibutuhkan. Kelima, hindari utang konsumtif dan gunakan fasilitas kredit hanya untuk kebutuhan produktif yang jelas manfaatnya.</p>`,
  },
  {
    title: 'Syarat dan Cara Mengajukan Kredit Usaha Rakyat',
    excerpt:
      'Kredit usaha rakyat dirancang untuk mendukung pelaku UMKM mengembangkan bisnisnya dengan bunga rendah.',
    content: `<p>Kredit usaha rakyat merupakan fasilitas pembiayaan yang ditujukan bagi pelaku usaha mikro, kecil, dan menengah yang membutuhkan tambahan modal kerja atau investasi. Program ini dirancang dengan persyaratan yang relatif mudah dijangkau dibandingkan kredit komersial biasa.</p><p>Untuk mengajukan, calon debitur umumnya perlu menyiapkan dokumen identitas, bukti usaha yang telah berjalan minimal enam bulan, serta laporan keuangan sederhana. Petugas bank kemudian akan melakukan survei kelayakan usaha sebelum kredit disetujui.</p><p>Pelaku usaha disarankan untuk berkonsultasi langsung dengan petugas kredit guna mendapatkan simulasi angsuran yang sesuai dengan kemampuan bayar.</p>`,
  },
  {
    title: 'Pentingnya Dana Darurat Sebelum Berinvestasi',
    excerpt:
      'Sebelum mulai berinvestasi, pastikan Anda telah memiliki dana darurat yang memadai sebagai jaring pengaman.',
    content: `<p>Dana darurat adalah simpanan yang disiapkan khusus untuk menghadapi situasi tak terduga, seperti kehilangan pekerjaan, biaya perbaikan mendadak, atau keperluan medis darurat. Idealnya, dana darurat setara dengan tiga hingga enam kali pengeluaran bulanan.</p><p>Banyak orang tergoda untuk langsung berinvestasi tanpa memiliki dana darurat yang cukup. Padahal, tanpa jaring pengaman ini, seseorang berisiko harus mencairkan investasi di saat yang tidak tepat atau bahkan berutang saat menghadapi kondisi darurat.</p><p>Simpan dana darurat pada produk yang mudah dicairkan seperti tabungan, bukan pada instrumen investasi yang nilainya bisa berfluktuasi.</p>`,
  },
  {
    title: 'Mengenal Suku Bunga Deposito dan Cara Menghitung Keuntungannya',
    excerpt:
      'Memahami cara kerja suku bunga deposito membantu Anda memperkirakan hasil yang akan diperoleh.',
    content: `<p>Suku bunga deposito dinyatakan dalam persentase per tahun, namun perhitungannya disesuaikan dengan jangka waktu penempatan dana. Misalnya, deposito dengan bunga delapan persen per tahun untuk penempatan tiga bulan akan menghasilkan bunga sekitar dua persen dari pokok dana.</p><p>Perlu diketahui, bunga deposito juga dikenakan pajak sesuai ketentuan yang berlaku, sehingga hasil bersih yang diterima nasabah akan sedikit lebih rendah dari perhitungan kotor.</p><p>Nasabah dapat memilih untuk mencairkan bunga setiap bulan atau membiarkannya menambah pokok deposito, tergantung kebutuhan arus kas masing-masing.</p>`,
  },
  {
    title: 'Kredit Konsumtif vs Kredit Produktif: Kenali Perbedaannya',
    excerpt:
      'Tidak semua kredit memiliki tujuan yang sama — memahami jenisnya penting sebelum mengajukan pinjaman.',
    content: `<p>Kredit konsumtif adalah pinjaman yang digunakan untuk memenuhi kebutuhan pribadi yang tidak menghasilkan pendapatan tambahan, seperti pembelian kendaraan atau barang elektronik. Kredit jenis ini sebaiknya digunakan secara bijak agar tidak membebani arus kas bulanan.</p><p>Sebaliknya, kredit produktif digunakan untuk kegiatan yang berpotensi menghasilkan pendapatan, seperti modal usaha atau pembelian peralatan produksi. Idealnya, cicilan kredit produktif dapat tertutup dari hasil usaha yang dibiayai.</p><p>Sebelum mengajukan kredit apa pun, pastikan total cicilan tidak melebihi sepertiga dari total penghasilan bulanan agar kondisi keuangan tetap sehat.</p>`,
  },
  {
    title: 'Manfaat Menabung Sejak Dini bagi Generasi Muda',
    excerpt:
      'Kebiasaan menabung yang dibangun sejak usia muda memberikan fondasi keuangan yang kuat di masa depan.',
    content: `<p>Menabung sejak usia muda memberikan banyak manfaat jangka panjang. Selain membentuk kebiasaan finansial yang disiplin, generasi muda yang terbiasa menabung juga lebih siap menghadapi kebutuhan mendesak tanpa harus berutang.</p><p>Bunga majemuk menjadi salah satu alasan mengapa menabung sejak dini sangat menguntungkan. Semakin lama dana ditempatkan, semakin besar potensi pertumbuhannya dari akumulasi bunga.</p><p>Bank kini juga menawarkan produk tabungan pelajar dengan setoran awal ringan dan bebas biaya administrasi, sehingga cocok untuk memperkenalkan literasi keuangan sejak dini.</p>`,
  },
  {
    title: 'Cara Menyusun Anggaran Bulanan yang Realistis',
    excerpt:
      'Anggaran yang realistis membantu mencegah pengeluaran berlebih dan menjaga keseimbangan keuangan.',
    content: `<p>Menyusun anggaran bulanan dimulai dengan mencatat seluruh sumber pemasukan, kemudian mengalokasikannya ke dalam beberapa pos: kebutuhan pokok, tabungan, cicilan, dan hiburan. Metode 50-30-20 sering digunakan sebagai panduan awal, yaitu 50% untuk kebutuhan, 30% untuk keinginan, dan 20% untuk tabungan atau investasi.</p><p>Penting untuk mengevaluasi anggaran secara berkala, minimal setiap bulan, guna menyesuaikan dengan perubahan kebutuhan atau pendapatan. Pencatatan pengeluaran harian juga membantu mengidentifikasi kebocoran anggaran yang tidak disadari.</p><p>Konsistensi dalam menjalankan anggaran jauh lebih penting daripada kesempurnaan rencana di atas kertas.</p>`,
  },
  {
    title: 'Apa itu Bunga Berjalan dan Bagaimana Pengaruhnya pada Deposito?',
    excerpt:
      'Bunga berjalan menjadi salah satu pertimbangan penting saat memilih jangka waktu penempatan deposito.',
    content: `<p>Bunga berjalan adalah akumulasi bunga yang telah terbentuk sejak tanggal penempatan deposito hingga saat pencairan atau perpanjangan dilakukan. Jika deposito dicairkan sebelum jatuh tempo, nasabah biasanya tetap menerima bunga berjalan, namun dapat dikenakan biaya penalti sesuai ketentuan bank.</p><p>Memahami mekanisme ini penting agar nasabah dapat merencanakan jangka waktu deposito yang sesuai dengan kebutuhan likuiditas masing-masing, sehingga tidak perlu mencairkan dana sebelum waktunya.</p><p>Sebagai alternatif, nasabah yang membutuhkan fleksibilitas dapat mempertimbangkan deposito dengan tenor lebih pendek namun dapat diperpanjang otomatis.</p>`,
  },
  {
    title: 'Langkah Praktis Melunasi Utang Lebih Cepat',
    excerpt:
      'Strategi pelunasan utang yang tepat dapat membantu Anda terbebas dari beban cicilan lebih awal.',
    content: `<p>Salah satu strategi populer untuk melunasi utang adalah metode salju bola, yaitu melunasi utang dengan nominal terkecil terlebih dahulu sambil tetap membayar cicilan minimum utang lainnya. Metode ini memberikan motivasi psikologis karena utang kecil lebih cepat terlihat lunas.</p><p>Alternatif lain adalah metode longsoran, yaitu memprioritaskan pelunasan utang dengan suku bunga tertinggi terlebih dahulu, yang secara matematis lebih menghemat total bunga yang dibayarkan.</p><p>Apa pun metode yang dipilih, konsistensi dan disiplin dalam mengalokasikan dana ekstra untuk pelunasan menjadi kunci keberhasilan bebas dari utang.</p>`,
  },
  {
    title: 'Mengenal Produk Kredit Multiguna untuk Berbagai Kebutuhan',
    excerpt:
      'Kredit multiguna menawarkan fleksibilitas penggunaan dana untuk berbagai keperluan mendesak nasabah.',
    content: `<p>Kredit multiguna adalah fasilitas pinjaman yang dapat digunakan untuk berbagai keperluan, mulai dari biaya pendidikan, renovasi rumah, hingga kebutuhan mendesak lainnya. Berbeda dengan kredit dengan tujuan khusus, kredit multiguna memberikan keleluasaan bagi nasabah dalam menggunakan dana yang diperoleh.</p><p>Umumnya, kredit ini menggunakan agunan berupa sertifikat tanah, BPKB kendaraan, atau jaminan lain yang disetujui bank, sehingga suku bunganya cenderung lebih rendah dibandingkan kredit tanpa agunan.</p><p>Sebelum mengajukan, nasabah disarankan menghitung kemampuan angsuran bulanan agar tidak mengganggu kestabilan keuangan rumah tangga.</p>`,
  },
  {
    title: 'Kenali Biaya Tersembunyi dalam Produk Perbankan',
    excerpt:
      'Selain bunga, ada beberapa biaya lain yang perlu diperhatikan nasabah sebelum menggunakan produk perbankan.',
    content: `<p>Selain suku bunga, produk perbankan sering kali disertai biaya tambahan seperti biaya administrasi bulanan, biaya penalti pencairan dini, atau biaya transfer antarbank. Memahami seluruh komponen biaya ini penting agar nasabah tidak terkejut saat melihat potongan pada laporan rekening.</p><p>Sebelum membuka rekening atau mengajukan produk tertentu, nasabah sebaiknya membaca syarat dan ketentuan secara menyeluruh, serta menanyakan langsung kepada petugas bank mengenai seluruh biaya yang berlaku.</p><p>Transparansi biaya menjadi salah satu indikator penting dalam memilih lembaga keuangan yang dapat dipercaya.</p>`,
  },
  {
    title: 'Cara Membangun Kebiasaan Menabung yang Konsisten',
    excerpt:
      'Konsistensi lebih penting daripada besar kecilnya nominal yang ditabung setiap bulan.',
    content: `<p>Membangun kebiasaan menabung yang konsisten sering kali lebih menantang daripada menentukan berapa besar nominal yang harus ditabung. Salah satu cara efektif adalah menerapkan prinsip "bayar diri sendiri terlebih dahulu", yaitu menyisihkan dana tabungan segera setelah menerima pendapatan, sebelum dialokasikan untuk pengeluaran lain.</p><p>Menetapkan tujuan menabung yang jelas dan terukur, seperti dana liburan atau uang muka rumah, juga membantu menjaga motivasi. Memanfaatkan fitur autodebet ke rekening tabungan terpisah dapat mengurangi godaan untuk menggunakan dana tersebut.</p><p>Evaluasi progres tabungan secara berkala untuk menjaga semangat dan menyesuaikan target bila diperlukan.</p>`,
  },
  {
    title: 'Perbedaan Bunga Tetap dan Bunga Mengambang pada Kredit',
    excerpt:
      'Memahami jenis suku bunga kredit membantu nasabah memperkirakan besaran cicilan di masa mendatang.',
    content: `<p>Bunga tetap adalah suku bunga yang besarannya tidak berubah selama periode kredit berlangsung, sehingga nasabah dapat memperkirakan jumlah cicilan secara pasti dari awal hingga akhir masa pinjaman. Jenis bunga ini cocok bagi nasabah yang menginginkan kepastian dalam perencanaan keuangan.</p><p>Sebaliknya, bunga mengambang dapat berubah mengikuti kondisi pasar atau kebijakan suku bunga acuan, sehingga besaran cicilan berpotensi naik atau turun selama masa kredit berjalan.</p><p>Nasabah perlu mempertimbangkan profil risiko masing-masing sebelum memilih jenis bunga yang sesuai dengan kemampuan dan preferensi keuangan mereka.</p>`,
  },
];

async function main() {
  const author = await prisma.user.findFirst({
    where: { role: 'ADMIN' },
    orderBy: { createdAt: 'asc' },
  });

  if (!author) {
    throw new Error(
      'Tidak ada user dengan role ADMIN di database. Buat user admin terlebih dahulu lewat seed.ts atau panel admin sebelum menjalankan skrip ini.',
    );
  }

  console.log(`Memakai penulis: ${author.name} (${author.email})`);

  let dibuat = 0;
  let dilewati = 0;

  for (let i = 0; i < artikelList.length; i += 1) {
    const artikel = artikelList[i];
    const slug = slugify(artikel.title);

    const sudahAda = await prisma.post.findUnique({ where: { slug } });

    if (sudahAda) {
      console.log(`Lewati (sudah ada): ${artikel.title}`);
      dilewati += 1;
      continue;
    }

    // Tanggal terbit dibuat mundur berbeda-beda, satu artikel per dua hari,
    // supaya urutan "artikel terbaru" di beranda terlihat wajar saat diuji.
    const publishedAt = new Date();
    publishedAt.setDate(publishedAt.getDate() - (artikelList.length - i) * 2);

    await prisma.post.create({
      data: {
        title: artikel.title,
        slug,
        excerpt: artikel.excerpt,
        content: artikel.content,
        status: PostStatus.PUBLISHED,
        publishedAt,
        authorId: author.id,
      },
    });

    console.log(`Dibuat: ${artikel.title}`);
    dibuat += 1;
  }

  console.log(`\nSelesai. ${dibuat} artikel dibuat, ${dilewati} dilewati.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
