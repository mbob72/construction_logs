import { Global, Module } from '@nestjs/common';
import { validateEnv } from './env.validation';

@Global()
@Module({
  providers: [
    {
      provide: 'ENV_CONFIG',
      useFactory: () => validateEnv(process.env),
    },
  ],
  exports: ['ENV_CONFIG'],
})
export class ConfigModule {}
