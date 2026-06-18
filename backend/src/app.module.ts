import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthGuard } from './auth/auth.guard';
import { PrismaModule } from './prisma/prisma.module';
import { CategoryModule } from './category/category.module';
import { SubCategoryModule } from './sub-category/sub-category.module';
import { ProductModule } from './product/product.module';
import { ProductTagModule } from './product-tag/product-tag.module';
import { OrderModule } from './order/order.module';
import { OrderItemsModule } from './order-items/order-items.module';
import { ProductImageModule } from './product-image/product-image.module';
import { StoreStatusLogModule } from './store-status-log/store-status-log.module';
import { UserModule } from './user/user.module';
import { StoreModule } from './store/store.module';
import { AuthModule } from './auth/auth.module';
import { HomeModule } from './home/home.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { ChatModule } from './chat/chat.module';
import { SettingsModule } from './settings/settings.module';
import { NotificationModule } from './notification/notification.module';
import { SellerApplicationModule } from './seller-application/seller-application.module';
import { PaymentModule } from './payment/payment.module';

@Module({
  imports: [
    EventEmitterModule.forRoot(),
    // Default rate limit applied to every route: 100 requests per 60s window.
    // Sensitive routes tighten this with @Throttle; the Stripe webhook opts out
    // with @SkipThrottle (it must never be throttled).
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),
    // Drives the @Cron stale-checkout reconciliation in PaymentCleanupService.
    ScheduleModule.forRoot(),
    PrismaModule,
    CategoryModule,
    SubCategoryModule,
    ProductModule,
    ProductTagModule,
    OrderModule,
    OrderItemsModule,
    ProductImageModule,
    StoreStatusLogModule,
    UserModule,
    StoreModule,
    AuthModule,
    HomeModule,
    AnalyticsModule,
    ChatModule,
    SettingsModule,
    NotificationModule,
    SellerApplicationModule,
    PaymentModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Apply ThrottlerGuard globally so the default limit covers every route.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // Deny-by-default: every route requires authentication unless explicitly
    // marked @Public(). Registered after ThrottlerGuard so rate limiting still
    // applies to unauthenticated traffic. Role requirements are declared with
    // @Roles() and enforced by this same guard.
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}
