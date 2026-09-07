import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../../prisma/prisma.service';
import * as fs from 'fs/promises';
import * as path from 'path';

@Injectable()
export class TrashCleanupService {
  private readonly logger = new Logger(TrashCleanupService.name);
  private readonly documentsDir = path.join(
    process.cwd(),
    'storage',
    'documents',
  );

  constructor(private readonly prisma: PrismaService) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async bersihkanSampah() {
    const batas = new Date();
    batas.setDate(batas.getDate() - 30);

    const [posts, pages, products] = await Promise.all([
      this.prisma.post.deleteMany({
        where: { deletedAt: { lt: batas } },
      }),
      this.prisma.page.deleteMany({
        where: { deletedAt: { lt: batas } },
      }),
      this.prisma.product.deleteMany({
        where: { deletedAt: { lt: batas } },
      }),
    ]);

    const documents = await this.prisma.document.findMany({
      where: { deletedAt: { lt: batas } },
      select: { id: true, storedName: true },
    });

    for (const document of documents) {
      await fs
        .unlink(path.join(this.documentsDir, `${document.storedName}.pdf`))
        .catch(() => undefined);

      await this.prisma.document.delete({
        where: { id: document.id },
      });
    }

    const jumlah =
      posts.count + pages.count + products.count + documents.length;

    if (jumlah > 0) {
      this.logger.log(
        `${jumlah} item dihapus permanen dari tempat sampah`,
      );
    }
  }
}
