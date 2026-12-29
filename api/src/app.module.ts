import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './modules/auth/auth.module';
import { PostsModule } from './modules/posts/posts.module';
import { MediaModule } from './modules/media/media.module';
import { RevisionsModule } from './modules/revisions/revisions.module';
import { PagesModule } from './modules/pages/pages.module';
import { PageAssetsModule } from './modules/page-assets/page-assets.module';
import { ProductsModule } from './modules/products/products.module';
import { ProductCategoriesModule } from './modules/product-categories/product-categories.module';
import { DocumentsModule } from './modules/documents/documents.module';
import { DocumentCategoriesModule } from './modules/document-categories/document-categories.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { SlidersModule } from './modules/slider/sliders.module';
import { AnnouncementsModule } from './modules/announcements/announcements.module';
import { AuditModule } from './modules/audit/audit.module';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { UsersModule } from './modules/users/users.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { ScheduleModule } from '@nestjs/schedule';
import { TrashModule } from './modules/trash/trash.module';
import { SiteSettingsModule } from './modules/site-settings/site-settings.module';
import { RedirectsModule } from './modules/redirects/redirects.module';
import { validateEnv } from './common/utils/validate-env';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60000, limit: 100 }]),
    ConfigModule.forRoot({
      isGlobal: true,
      // ConfigModule memuat .env lebih dulu, lalu validasi dijalankan
      // sebelum module aplikasi lain diinisialisasi.
      validate: (config) => {
        validateEnv();
        return config;
      },
    }),
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'uploads'),
      serveRoot: '/uploads',
      serveStaticOptions: {
        index: false,
        maxAge: '365d',
        immutable: true,
      },
    }),
    PrismaModule,
    AuthModule,
    PostsModule,
    MediaModule,
    RevisionsModule,
    PagesModule,
    PageAssetsModule,
    ProductsModule,
    ProductCategoriesModule,
    DocumentsModule,
    DocumentCategoriesModule,
    CategoriesModule,
    SlidersModule,
    AnnouncementsModule,
    AuditModule,
    UsersModule,
    DashboardModule,
    TrashModule,
    SiteSettingsModule,
    RedirectsModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
