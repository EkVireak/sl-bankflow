BankFlow — Milestone 01: Project foundation
1. Technology decisions
Let's lock down the initial stack:
Layer	Technology
Frontend	React + TypeScript + Vite
Styling	Tailwind CSS
Routing	React Router
Server state	TanStack Query
Forms	React Hook Form + Zod
Backend	NestJS
Database	PostgreSQL
ORM	Prisma
API documentation	Swagger
Package manager	npm
We'll use npm workspaces to manage both applications in one repository.
2. Repository structure
Our initial structure:
bankflow/
├── apps/
│   ├── web/
│   └── api/
├── docker/
│   └── docker-compose.yml
├── package.json
├── .gitignore
└── README.md


One important decision: frontend and backend remain independent applications. We won't mix their responsibilities.





Milestone 02 — Prisma + Database integration
Target architecture
React application: Frontend
NestJS REST API: Prisma Client
PostgreSQL 17: bankflow_dev

Step 1. Install Prisma
We'll use:
- prisma — CLI and migrations.
- @prisma/client — database queries and generated TypeScript types.
- @nestjs/config — environment configuration.
Run from the repository root:
npm install -D prisma@6 --workspace=api
npm install @prisma/client@6 @nestjs/config --workspace=api

Step 2. Initialize Prisma
cd apps/api
npx prisma init --datasource-provider postgresql


Step 3. Configure the database connection
Open apps/api/.env:
DATABASE_URL="postgresql://bankflow:bankflow_dev@localhost:5432/bankflow_dev?schema=public"


Step 4. Define our first database schema
Open apps/api/prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model User {
  id        String   @id @default(uuid())
  email     String   @unique
  name      String
  password  String
  role      UserRole @default(OPERATOR)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

enum UserRole {
  ADMIN
  OPERATOR
}


Step 5. Generate the database migration
From apps/api:
npx prisma migrate dev --name init
npx prisma generate



Milestone 02 — Step 2: Integrate Prisma with NestJS
1. Generate Prisma module and service
From apps/api:
npx nest generate module prisma
npx nest generate service prisma

2. Implement PrismaService
Open src/prisma/prisma.service.ts:

import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';

import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}

3. Configure PrismaModule
Open src/prisma/prisma.module.ts:
import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}

<!-- using @Global() because Prisma is an application-wide infrastructure service. This avoids repeatedly importing the same module into every feature module. -->

4. Register PrismaModule
Open src/app.module.ts:
import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [PrismaModule],
})
export class AppModule {}

5. Test the database connection
npx nest generate module health
npx nest generate controller health

Open src/health/health.controller.ts:
import { Controller, Get } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async check() {
    await this.prisma.$queryRaw`SELECT 1`;

    return {
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    };
  }
}

6. Run NestJS
npm run start:dev