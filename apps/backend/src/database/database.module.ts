import { Global, Module, type OnModuleDestroy } from '@nestjs/common';
import { CierreBase, DB, databaseProvider } from './database.provider.js';

@Global()
@Module({
  providers: [databaseProvider, CierreBase],
  exports: [DB],
})
export class DatabaseModule implements OnModuleDestroy {
  constructor(private readonly cierre: CierreBase) {}

  async onModuleDestroy(): Promise<void> {
    await this.cierre.cerrar();
  }
}
