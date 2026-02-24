import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { CategoryModule } from './category/category.module';
import { SubCategoryModule } from './sub-category/sub-category.module';
import { ProductModule } from './product/product.module';
import { ProductTagModule } from './product-tag/product-tag.module';

@Module({
  imports: [PrismaModule, CategoryModule, SubCategoryModule, ProductModule, ProductTagModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
