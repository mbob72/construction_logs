import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import * as trpcExpress from '@trpc/server/adapters/express';
import { AppModule } from './app.module';
import { TrpcService } from './trpc/trpc.service';
import { createTrpcContext } from './trpc/trpc.context';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const trpcService = app.get(TrpcService);

  app.use(
    '/trpc',
    trpcExpress.createExpressMiddleware({
      router: trpcService.appRouter,
      createContext: ({ req }) => createTrpcContext(req, app),
    }),
  );

  await app.listen(Number(process.env.PORT ?? 3000));
}

bootstrap();
