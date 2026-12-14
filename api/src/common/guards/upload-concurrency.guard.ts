import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Response } from 'express';

// Unggahan ditampung penuh di memori (hingga 25 MB per berkas, lalu didekode untuk gambar).
// Membatasi jumlah unggahan yang diproses bersamaan menjaga pemakaian memori tetap terukur;
// sisanya diminta mencoba lagi sebentar. Dihitung global untuk semua rute unggah.
export const MAX_UNGGAHAN_BERSAMAAN = 4;

let berjalan = 0;

@Injectable()
export class UploadConcurrencyGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    if (berjalan >= MAX_UNGGAHAN_BERSAMAAN) {
      throw new HttpException(
        'Server sedang memproses unggahan lain. Coba lagi beberapa saat.',
        HttpStatus.SERVICE_UNAVAILABLE,
      );
    }

    berjalan += 1;
    let dilepas = false;
    const lepas = () => {
      if (dilepas) return;
      dilepas = true;
      berjalan -= 1;
    };
    // "close" selalu terpicu saat respons selesai atau koneksi putus.
    context.switchToHttp().getResponse<Response>().once('close', lepas);
    return true;
  }
}
