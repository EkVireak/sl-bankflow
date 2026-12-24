Customer Management.

We'll follow this flow:
1. Prisma model → define the database structure.
2. Migration → create the table in PostgreSQL.
3. NestJS service → implement business logic.
4. Controller → expose REST API endpoints.
5. Test → verify everything works.


Step 1 — Define the Customer model
Open apps/api/prisma/schema.prisma.
model Customer {
  id        String   @id @default(uuid())
  firstName String
  lastName  String
  email     String?  @unique
  phone     String?  @unique
  address   String?
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

From apps/api:
npx prisma migrate dev --name add_customer


Step 2 — Generate the Customers module
npx nest generate module customers
npx nest generate service customers
npx nest generate controller customers

Understand the responsibilities
Component	Responsibility
CustomersModule	Groups customer-related functionality
CustomersService	Handles customer business logic and database operations
CustomersController	Handles HTTP requests and responses


Step 3 — Implement CustomersService
Open src/customers/customers.service.ts.
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.customer.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}

Step 4 — Implement CustomersController
Open src/customers/customers.controller.ts:
import { Controller, Get } from '@nestjs/common';
import { CustomersService } from './customers.service';

@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  findAll() {
    return this.customersService.findAll();
  }
}

Step 5 — Register the service
Open src/customers/customers.module.ts
import { Module } from '@nestjs/common';
import { CustomersController } from './customers.controller';
import { CustomersService } from './customers.service';

@Module({
  controllers: [CustomersController],
  providers: [CustomersService],
})
export class CustomersModule {}


Step 6 — Create a customer
Before writing code, one important decision: we shouldn't accept arbitrary fields directly from the request and pass them to Prisma. We'll introduce a DTO (Data Transfer Object) to define and validate the incoming data.

We'll use class-validator and class-transformer.

npm install class-validator class-transformer --workspace=api


Step 7 — Create CreateCustomerDto
Create a new folder and file:
src/
└── customers/
    └── dto/
        └── create-customer.dto.ts


Why DTO?

A DTO defines the structure of data allowed to enter our application.

For example:
- firstName must be a string.
- email, when supplied, must be a valid email.
- address is optional.
- Maximum lengths prevent unnecessarily large input.


Step 8 — Enable validation globally
Open src/main.ts.
Add ValidationPipe:
import { ValidationPipe } from '@nestjs/common';

Then inside bootstrap():
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);

For example, whitelist removes properties without validation decorators, while forbidNonWhitelisted rejects requests containing unexpected properties.

Step 9 — Add create method to CustomersService
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCustomerDto } from './dto/create-customer.dto';

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    return this.prisma.customer.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async create(dto: CreateCustomerDto) {
    return this.prisma.customer.create({
      data: dto,
    });
  }
}

Step 10 — Add POST endpoint
In customers.controller.ts
import { Controller, Get, Post, Body } from '@nestjs/common';
import { CustomersService } from './customers.service';
import { CreateCustomerDto } from './dto/create-customer.dto';

@Controller('customers')
export class CustomersController {
  constructor(private readonly customersService: CustomersService) {}

  @Get()
  findAll() {
    return this.customersService.findAll();
  }

  @Post()
  create(@Body() dto: CreateCustomerDto) {
    return this.customersService.create(dto);
  }
}


Step 11 — Test POST /customers
Use Postman, Bruno, or another API client.
POST
**http://localhost:3000/customers**

Request body
{
  "firstName": "Dara",
  "lastName": "Sok",
  "email": "dara@example.com",
  "phone": "012345678",
  "address": "Siem Reap, Cambodia"
}

Expected response
{
  "id": "generated-uuid",
  "firstName": "Dara",
  "lastName": "Sok",
  "email": "dara@example.com",
  "phone": "012345678",
  "address": "Siem Reap, Cambodia",
  "createdAt": "2026-12-24T...",
  "updatedAt": "2026-12-24T..."
}

UUID and timestamps are generated by Prisma/database defaults.



What's the difference between @Body() and @Param() in NestJS?
NestJS has three commonly used decorators for extracting request data:
Decorator	Extracts from	Example
@Body()	Request body	JSON payload
@Param()	URL path parameters	/customers/123
@Query()	URL query parameters	/customers?page=1

Quick comparison
URL	Interpretation
/customers/123	One path parameter
/customers/123/accounts	One path parameter + static segment
/customers/123/abc	Two path parameters, if defined that way
/customers/123?status=active	Path parameter + query parameter


Step 12 — Get a customer by ID
First, add findOne() to customers.service.ts:
import { Injectable, NotFoundException } from '@nestjs/common';

// Inside CustomersService
async findOne(id: string) {
  const customer = await this.prisma.customer.findUnique({
    where: { id },
  });

  if (!customer) {
    throw new NotFoundException('Customer not found');
  }

  return customer;
}
Then add this to customers.controller.ts:
@Get(':id')
findOne(@Param('id') id: string) {
  return this.customersService.findOne(id);
}

Step 13 — Update a customer
Create another DTO:
src/customers/dto/update-customer.dto.ts
import { PartialType } from '@nestjs/mapped-types';
import { CreateCustomerDto } from './create-customer.dto';

export class UpdateCustomerDto extends PartialType(CreateCustomerDto) {}

Install the required package:
npm install @nestjs/mapped-types --workspace=api

Why PartialType?

It makes every property in CreateCustomerDto optional.
For example, you can update only the first name without submitting the entire customer record.

Add this to customers.service.ts:
async update(id: string, dto: UpdateCustomerDto) {
  await this.findOne(id);

  return this.prisma.customer.update({
    where: { id },
    data: dto,
  });
}

Add to customers.controller.ts:
@Patch(':id')
update(
  @Param('id') id: string,
  @Body() dto: UpdateCustomerDto,
) {
  return this.customersService.update(id, dto);
}

Step 14 — Delete a customer
Add to customers.service.ts:
async remove(id: string) {
  await this.findOne(id);

  return this.prisma.customer.delete({
    where: { id },
  });
}


Add to customers.controller.ts:
@Delete(':id')
remove(@Param('id') id: string) {
  return this.customersService.remove(id);
}

Step 15 — Test the complete API