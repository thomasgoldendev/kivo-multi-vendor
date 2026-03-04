import { Module } from '@nestjs/common';
import { StoreStatusLogService } from './store-status-log.service';
import { StoreStatusLogController } from './store-status-log.controller';

@Module({
  controllers: [StoreStatusLogController],
  providers: [StoreStatusLogService],
})
export class StoreStatusLogModule {}
