---
name: cheebo-backend-feature
description: "Add a new NestJS feature module to the Cheebo backend. Use when creating new API endpoints, controllers, services, DTOs, or Prisma-backed resources. Covers: REST controller patterns, service layer with PrismaService, pagination, transactions, guards, DTOs with class-validator, file uploads, error handling."
argument-hint: "Describe the feature (e.g. 'review module with CRUD endpoints')"
---

# Cheebo Backend Feature Skill

## Tech Stack
- **NestJS** with Prisma ORM (MySQL/MariaDB) — client generated at `src/generated/prisma`
- **Better Auth** for session-based authentication (email+password, email verification via Nodemailer)
- **class-validator** + **class-transformer** + **@nestjs/swagger** for DTOs
- **multer** disk storage for file uploads
- **EventEmitter** + `NotificationService` for side-effect notifications
- No global route prefix; Swagger at `/swagger`; static files served from `./uploads` at `/uploads`

---

## Local Database

**MariaDB 11.8** running as a systemd service (`mariadb.service`)

| Field | Value |
|---|---|
| Host | `localhost` |
| Port | `3306` |
| Database | `cheebo` |
| Username | `root` |
| Password | `root` |
| Driver | MariaDB |

**Connection string format**: `mariadb://root:root@localhost:3306/cheebo`

> `buildDatabaseUrl()` in `src/common/database-url.ts` assembles the URL from `DB_*` env vars.
> It must use the `mariadb://` scheme — **not** `mysql://` — or `@prisma/adapter-mariadb` will throw a parse error.

**Seed**: `npx tsx prisma/seed.ts` (requires `import 'dotenv/config'` at the top to load `.env`)

Seed credentials (all use password `Password123`):
- Admin: `admin@cheebo.app`
- Sellers: `sarah@example.com`, `james@example.com`, `emily@example.com`, `marcus@example.com`, `olivia@example.com`

**Migrations**: `pnpm prisma migrate deploy` (applies all migrations from `prisma/migrations/`)

---

## What's Already Built

### Registered Modules (do not recreate these)
`Category`, `SubCategory`, `Product`, `ProductTag`, `ProductImage`, `Order`, `OrderItems`, `Store`, `StoreStatusLog`, `User`, `Auth`, `Home`, `Analytics`, `Chat`, `Settings`, `Notification`, `Prisma`

### Prisma Models

| Model | Key Fields |
|---|---|
| `User` | id (String), name, email (@unique), role (UserRole), isBanned, isPremium, premiumExpiresAt |
| `Store` | id (Int @autoincrement), name, description, logoUrl?, thumbnailUrl?, currentStatus (StoreStatus), template (StoreTemplate), userId |
| `Product` | id (Int), name, description, price, displayPrice, stock, status (ProductStatus), isBanned, verificationStatus (VerificationStatus), verificationNote?, subcategoryId, thumbnailId?, storeId |
| `Order` | id (Int), userId, storeId, status (OrderStatus), totalAmount, city/state/country/zipCode/streetAddress, notes? |
| `OrderItems` | id (Int), orderId, productId, quantity, unitPrice, subtotal |
| `Category` | id (Int), name |
| `Subcategory` | id (Int), name, categoryId |
| `ProductImage` | id (Int), url, alt?, productId |
| `ProductTag` | id (Int), name (@unique) — M2M with Product |
| `Notification` | id (Int), userId, type, title, message, read (false), metadata (Json?) |
| `StoreStatusLog` | id (Int), storeId, status, reason (StoreStatusReason?), title, description?, isResolved, resolvedAt? |
| `FeaturedProduct` | id (Int), productId (@unique), position |
| `FeaturedStore` | id (Int), storeId (@unique), position |
| `Setting` | key (String @id), value (String @db.Text) |
| `Session` / `Account` / `Verification` | Better Auth tables — do not modify |

### Prisma Enums (import from `src/generated/prisma`)

| Enum | Values |
|---|---|
| `UserRole` | CUSTOMER, SELLER, ADMIN |
| `StoreStatus` | PENDING, ACTIVE, SUSPENDED, REJECTED |
| `StoreTemplate` | DEFAULT, MINIMAL, MODERN, CLASSIC |
| `OrderStatus` | PENDING, CONFIRMED, PROCESSING, SHIPPED, DELIVERED, CANCELLED, REFUNDED |
| `ProductStatus` | AVAILABLE, UNAVAILABLE |
| `VerificationStatus` | PENDING, APPROVED, REJECTED |
| `StoreStatusReason` | VIOLATION_OF_TERMS, EMAIL_VERIFICATION, LEGAL_DOCUMENTS, PAYMENT_ISSUES, SCAM_SUSPICION, STORE_ACTIVATION, OTHER |

### Implemented Endpoints (reference — avoid duplicating)

**Store** (`/store`): POST, GET, GET /dashboard, GET /search, GET /store-names, GET /:id/page, GET /:id, PATCH /:id, PATCH /:id/status, DELETE /:id, POST /:id/logo, POST /:id/thumbnail

**Product** (`/product`): Full CRUD + /dashboard, /by-categories, /by-category/:id, /by-store/:id, /search, PATCH /:id/ban, PATCH /:id/unban, PATCH /:id/verify, POST /:id/image

**Order** (`/order`): POST, GET, GET /dashboard, GET /:id, PATCH /:id, DELETE /:id

**User** (`/user`): Full CRUD + /display, /users-with-emails, POST /upgrade-premium, GET /premium-status, PATCH /:id/ban, PATCH /:id/unban, POST /:id/avatar

**Category** (`/category`): CRUD + /category-names, /categoy-names-and-subcategories-names *(typo in path — keep as-is)*

**SubCategory** (`/sub-category`): CRUD + /subcategory-names

**OrderItems** (`/order-items`): CRUD

**ProductImage** (`/product-image`): CRUD

**ProductTag** (`/product-tag`): CRUD paginated

**StoreStatusLog** (`/store-status-log`): CRUD + /dashboard [AuthGuard, SELLER scoped]

**Analytics** (`/analytics`): GET / [ADMIN], GET /store [SELLER]

**Chat** (`/chat`): POST / [AuthGuard, ADMIN] — AI assistant with message+sessionId

**Notification** (`/notification`): GET /stream (SSE), GET /, GET /unread-count, PATCH /:id/read, PATCH /read-all — all guarded

**Settings** (`/settings`): GET / (public), PUT /name [ADMIN], POST /logo [ADMIN]

**Home** (`/home`): GET /featured, GET /featured/ids, PUT /featured/products, PUT /featured/stores

### Notification Event System

Fire events from any service via `NotificationService`:

```ts
// Event names (defined in notification.listener.ts)
'notification.new_product'
'notification.new_store'
'notification.product_verified'
'notification.product_rejected'
'notification.store_verified'
'notification.store_rejected'

// Usage in a service
this.notificationService.notifyAdmins(type, title, message, metadata?)
  .catch(() => undefined);  // fire-and-forget
```

### Common Utilities (`src/common/`)

- `PaginationDto` (`src/common/dto/pagination.dto.ts`): `page` (≥1), `limit` (1–100, default 10), `sort` (`newest|price-asc|price-desc`), `search?`
- `PaginatedResult<T>` interface: `{ data: T[], meta: { total, page, limit, totalPages } }`
- `multerStorage(destination)`: disk storage with MIME whitelist + max 5MB from env
- `buildDatabaseUrl()`: builds `DATABASE_URL` from env parts if not already set

---

## Procedure

### 1. Generate the module skeleton

Create the folder `src/<resource>/` containing:
- `<resource>.module.ts`
- `<resource>.controller.ts`
- `<resource>.service.ts`
- `dto/create-<resource>.dto.ts`
- `dto/update-<resource>.dto.ts`

### 2. Controller conventions

```ts
import { Controller, Get, Post, Patch, Delete, Param, Body, UseGuards, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiParam } from '@nestjs/swagger';
import { AuthGuard } from '../auth/guards/auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';

@ApiTags('Resources')             // always add ApiTags
@Controller('resource')
export class ResourceController {
  constructor(private readonly resourceService: ResourceService) {}

  @Post()
  @UseGuards(AuthGuard)           // guard is PER-ROUTE, not class-level
  @ApiOperation({ summary: 'Create a resource' })
  create(@Body() dto: CreateResourceDto, @CurrentUser() user: { id: string; role: string }) {
    return this.resourceService.create(dto, user);
  }

  @Get()
  @ApiOperation({ summary: 'List resources (paginated)' })
  findAll(@Query() query: PaginationDto) {
    return this.resourceService.findAll(query);
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: Number })
  @ApiOperation({ summary: 'Get resource by id' })
  findOne(@Param('id') id: string) {
    return this.resourceService.findOne(+id);  // coerce with +id inline
  }

  @Patch(':id')
  @UseGuards(AuthGuard)
  @ApiOperation({ summary: 'Update resource' })
  update(@Param('id') id: string, @Body() dto: UpdateResourceDto) {
    return this.resourceService.update(+id, dto);
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  @Roles('ADMIN')                 // combine with @UseGuards(AuthGuard) for RBAC
  @ApiOperation({ summary: 'Delete resource (admin only)' })
  remove(@Param('id') id: string) {
    return this.resourceService.remove(+id);
  }
}
```

**Key rules:**
- `@ApiTags`, `@ApiOperation`, and `@ApiParam` on **every** route — no exceptions
- Guards applied **per-route** (`@UseGuards(AuthGuard)`), not at class level
- Role scoping via `@Roles('ADMIN' | 'SELLER' | 'CUSTOMER')` + `AuthGuard` (guard reads the metadata)
- Route params always coerced inline: `+id`, never `parseInt(id)`
- Inline role branching in handler when behaviour differs by role (e.g., `user.role === 'SELLER' ? user.id : undefined`)

### 3. Service conventions

```ts
import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ResourceService {
  // Reusable include object — define once, reference everywhere
  private readonly includeRelations = {
    user: true,
    store: true,
  } as const;

  constructor(private readonly prismaService: PrismaService) {}

  // ── Paginated list ──────────────────────────────────────────────
  async findAll({ page = 1, limit = 10 }: PaginationDto) {
    const skip = (page - 1) * limit;
    const where = { /* build filter */ };
    const [data, total] = await Promise.all([          // always Promise.all for pagination
      this.prismaService.resource.findMany({ where, skip, take: limit, include: this.includeRelations }),
      this.prismaService.resource.count({ where }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }

  // ── Single record ───────────────────────────────────────────────
  async findOne(id: number) {
    const record = await this.prismaService.resource.findUnique({
      where: { id },
      include: this.includeRelations,
    });
    if (!record) throw new NotFoundException(`Resource with ID ${id} not found`);
    return record;
  }

  // ── Create with conflict check + multi-table transaction ────────
  async create(dto: CreateResourceDto, user: { id: string }) {
    const existing = await this.prismaService.resource.findFirst({ where: { name: dto.name } });
    if (existing) throw new ConflictException('Resource with this name already exists');

    return this.prismaService.$transaction(async (tx) => {   // use $transaction for multi-step writes
      const record = await tx.resource.create({ data: { ...dto, userId: user.id } });
      await tx.relatedTable.create({ data: { resourceId: record.id, ... } });
      return tx.resource.findUnique({ where: { id: record.id }, include: this.includeRelations });
    });
  }

  // ── Business rule guard ─────────────────────────────────────────
  private async assertLimit(userId: string) {
    const count = await this.prismaService.resource.count({ where: { userId } });
    if (count >= 10) throw new BadRequestException('Free accounts are limited to 10 resources.');
  }
}
```

**Key rules:**
- Inject `PrismaService` directly — no repository abstraction layer
- `Promise.all([findMany, count])` for **all** paginated queries
- `$transaction` for any operation touching multiple tables
- Fire-and-forget notifications: `this.notificationService.notify(...).catch(() => undefined)`
- Private helper methods for recurring checks (limit assertions, permission checks)
- Business rules (premium tier, free limits) live **in the service**, not the controller

### 4. DTO conventions

```ts
// create-resource.dto.ts
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsInt, IsEnum, IsUrl } from 'class-validator';
import { ResourceStatus } from '../generated/prisma/enums';

export class CreateResourceDto {
  @ApiProperty({ example: 'My Resource' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'A description' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional({ enum: ResourceStatus })
  @IsOptional()
  @IsEnum(ResourceStatus)                        // enums from src/generated/prisma/enums
  status?: ResourceStatus;
}

// update-resource.dto.ts
import { PartialType } from '@nestjs/swagger';   // always use @nestjs/swagger PartialType, not @nestjs/mapped-types
import { CreateResourceDto } from './create-resource.dto';
export class UpdateResourceDto extends PartialType(CreateResourceDto) {}

// query-resource.dto.ts (for @Query() params)
import { Type } from 'class-transformer';
import { IsOptional, IsInt, Min } from 'class-validator';
import { PaginationDto } from '../common/dto/pagination.dto';

export class QueryResourceDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)   // required for query-string number coercion
  @IsInt() @Min(1)
  categoryId?: number;
}
```

**Key rules:**
- `@ApiProperty` / `@ApiPropertyOptional` **paired with every** validator decorator
- `@Type(() => Number)` on numeric query params (class-transformer coercion)
- `UpdateXxxDto extends PartialType(CreateXxxDto)` — import `PartialType` from `@nestjs/swagger`
- Enums imported from `src/generated/prisma/enums` or `src/generated/prisma`
- Custom messages only where the default is ambiguous: `@IsNotEmpty({ message: 'Name is required' })`

### 5. Error handling

Use NestJS built-in HTTP exceptions — no custom exception filters:

| Situation | Exception |
|---|---|
| Record not found | `NotFoundException(\`Resource \${id} not found\`)` |
| Duplicate / already exists | `ConflictException('...')` |
| Business rule violation | `BadRequestException('...')` |
| Not logged in | `UnauthorizedException('Not authenticated')` |
| Wrong role | `UnauthorizedException('Insufficient permissions')` |

### 6. File upload routes

```ts
import { UseInterceptors, UploadedFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiBody } from '@nestjs/swagger';
import { multerStorage } from '../common/multer/multer.config';

@Post(':id/image')
@UseGuards(AuthGuard)
@UseInterceptors(FileInterceptor('file', multerStorage('uploads/resources')))
@ApiConsumes('multipart/form-data')
@ApiBody({ schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } } })
@ApiOperation({ summary: 'Upload resource image' })
uploadImage(@Param('id') id: string, @UploadedFile() file: Express.Multer.File) {
  return this.resourceService.updateImage(+id, file.filename);
}
```

`multerStorage(destination)` reads allowed MIME types and max size from env.

### 7. Register the module

1. Create `ResourceModule` importing any cross-module dependencies:
```ts
@Module({
  imports: [NotificationModule],   // only if using NotificationService
  controllers: [ResourceController],
  providers: [ResourceService],
  exports: [ResourceService],      // only if other modules need it
})
export class ResourceModule {}
```

2. Add `ResourceModule` to `AppModule`'s `imports` array in `src/app.module.ts`.

`PrismaModule` is **global** — do not add it to per-feature module imports.

---

## Checklist

- [ ] Controller has `@ApiTags` + `@ApiOperation` on every route
- [ ] Guards applied per-route, not at class level
- [ ] Route params coerced with `+id` inline
- [ ] Service uses `Promise.all` for pagination
- [ ] `$transaction` used for multi-table writes
- [ ] `UpdateDto` uses `PartialType` from `@nestjs/swagger`
- [ ] Query DTOs use `@Type(() => Number)` for numeric params
- [ ] Errors thrown with built-in NestJS exceptions
- [ ] Module added to `AppModule`
