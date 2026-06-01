import { Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { InjectDb, DbClient } from '../../database/database.provider';
import { demoUsers } from '../../database/schema';

@Injectable()
export class DemoUsersRepository {
  constructor(@InjectDb() private readonly db: DbClient) {}

  async listActive() {
    return this.db.select().from(demoUsers).where(eq(demoUsers.isActive, true));
  }

  async findById(id: string) {
    return this.db.query.demoUsers.findFirst({ where: eq(demoUsers.id, id) });
  }

  async findActiveById(id: string) {
    return this.db.query.demoUsers.findFirst({
      where: and(eq(demoUsers.id, id), eq(demoUsers.isActive, true)),
    });
  }
}
