import { Module } from '@nestjs/common';
import { TrashCleanupService } from './trash-cleanup.service';

@Module({
  providers: [TrashCleanupService],
})
export class TrashModule {}
