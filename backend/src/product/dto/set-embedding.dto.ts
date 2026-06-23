import { ArrayMaxSize, ArrayMinSize, IsArray, IsNumber } from 'class-validator';
import { EMBEDDING_DIMENSION } from '../embedding.constants';

/**
 * Body for the internal `PATCH /product/:id/embedding` callback. The vector
 * must be exactly `EMBEDDING_DIMENSION` finite numbers; anything else is
 * rejected by the global ValidationPipe before it reaches the service.
 */
export class SetEmbeddingDto {
  @IsArray()
  @ArrayMinSize(EMBEDDING_DIMENSION)
  @ArrayMaxSize(EMBEDDING_DIMENSION)
  @IsNumber({}, { each: true })
  embedding: number[];
}
