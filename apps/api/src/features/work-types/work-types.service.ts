import { Injectable } from '@nestjs/common';
import { WorkTypesRepository } from './work-types.repository';
import { throwAppError } from '../../common/errors/app-error';

@Injectable()
export class WorkTypesService {
  constructor(private readonly repository: WorkTypesRepository) {}

  list(includeInactive = false) {
    return this.repository.list(includeInactive);
  }

  async requireAvailable(id: string) {
    const item = await this.repository.findById(id);
    if (!item) {
      throwAppError({ code: 'WORK_TYPE_NOT_FOUND', message: 'Work type was not found', trpcCode: 'NOT_FOUND' });
    }
    if (!item.isActive) {
      throwAppError({ code: 'WORK_TYPE_NOT_AVAILABLE', message: 'Work type is inactive', trpcCode: 'BAD_REQUEST' });
    }
    return item;
  }

  async create(input: { name: string; defaultUnit: string }) {
    const duplicate = await this.repository.findByNameInsensitive(input.name.trim());
    if (duplicate) {
      throwAppError({ code: 'DUPLICATE_WORK_TYPE', message: 'Duplicate work type name', trpcCode: 'CONFLICT' });
    }
    return this.repository.create({ name: input.name.trim(), defaultUnit: input.defaultUnit.trim() });
  }

  async update(id: string, input: Partial<{ name: string; defaultUnit: string; isActive: boolean }>) {
    if (input.name) {
      const duplicate = await this.repository.findByNameInsensitive(input.name.trim());
      if (duplicate && duplicate.id !== id) {
        throwAppError({ code: 'DUPLICATE_WORK_TYPE', message: 'Duplicate work type name', trpcCode: 'CONFLICT' });
      }
    }
    const updated = await this.repository.update(id, input);
    if (!updated) {
      throwAppError({ code: 'WORK_TYPE_NOT_FOUND', message: 'Work type was not found', trpcCode: 'NOT_FOUND' });
    }
    return updated;
  }

  disable(id: string) {
    return this.update(id, { isActive: false });
  }
}
