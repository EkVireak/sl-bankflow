import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';
// using @Global() because Prisma is an application-wide infrastructure service. This avoids repeatedly importing the same module into every feature module.
@Global()
@Module({
  providers: [PrismaService],
  exports: [PrismaService],
})
export class PrismaModule {}