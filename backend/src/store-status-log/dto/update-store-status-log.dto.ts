import { PartialType } from '@nestjs/swagger';
import { CreateStoreStatusLogDto } from './create-store-status-log.dto';

export class UpdateStoreStatusLogDto extends PartialType(CreateStoreStatusLogDto) {}
