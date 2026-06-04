import { AppError } from '../common/errors/app-error';
import { getAppErrorFormatData, getDirectAppErrorFormatData } from './trpc.procedures';

describe('trpc procedures error formatting', () => {
  it('formats AppError instances', () => {
    const error = new AppError('VERSION_CONFLICT', 'Changed', 'CONFLICT', { conflictVersion: 2 });

    expect(getAppErrorFormatData(error)).toEqual({
      appCode: 'VERSION_CONFLICT',
      appData: { conflictVersion: 2 },
      message: 'Changed',
    });
  });

  it('formats AppError-like causes from another runtime boundary', () => {
    const error = {
      code: 'VERSION_CONFLICT',
      data: { conflictVersion: 2 },
      message: 'Changed',
      trpcCode: 'CONFLICT',
    };

    expect(getAppErrorFormatData(error)).toEqual({
      appCode: 'VERSION_CONFLICT',
      appData: { conflictVersion: 2 },
      message: 'Changed',
    });
  });

  it('formats direct app data attached to TRPCError', () => {
    expect(getDirectAppErrorFormatData({
      appCode: 'VERSION_CONFLICT',
      appData: { conflictVersion: 2 },
      message: 'Changed',
    })).toEqual({
      appCode: 'VERSION_CONFLICT',
      appData: { conflictVersion: 2 },
      message: 'Changed',
    });
  });
});
