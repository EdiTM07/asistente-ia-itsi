import { describe, it, expect, vi } from 'vitest';
import { createSystemService } from '../../../src/modules/system/system.service.js';
import { UpstreamError } from '../../../src/core/errors/index.js';

describe('system.service', () => {
  it('returns ok status when database ping succeeds', async () => {
    const systemRepository = {
      ping: vi.fn().mockResolvedValue(true),
    };
    const service = createSystemService({
      systemRepository,
      storageBucket: 'documentos-originales',
    });

    await expect(service.getHealth()).resolves.toEqual({ status: 'ok', db: 'ok' });
    expect(systemRepository.ping).toHaveBeenCalledTimes(1);
  });

  it('throws UpstreamError when database ping fails', async () => {
    const systemRepository = {
      ping: vi.fn().mockRejectedValue(new Error('connection refused')),
    };
    const service = createSystemService({
      systemRepository,
      storageBucket: 'documentos-originales',
    });

    await expect(service.getHealth()).rejects.toBeInstanceOf(UpstreamError);
  });

  it('aggregates system verification details', async () => {
    const systemRepository = {
      getTableCounts: vi.fn().mockResolvedValue({ documents: 2, chunks: 10 }),
      getVectorExtension: vi.fn().mockResolvedValue({ active: true, schema: 'extensions' }),
      getSampleVectorDims: vi.fn().mockResolvedValue(768),
      getStorageBucket: vi.fn().mockResolvedValue({
        exists: true,
        isPrivate: true,
        fileSizeLimit: 20971520,
      }),
    };
    const service = createSystemService({
      systemRepository,
      storageBucket: 'documentos-originales',
    });

    const result = await service.verifySystem();
    expect(result).toEqual({
      tables: { documents: 2, chunks: 10 },
      vectorExtension: { active: true, schema: 'extensions' },
      vectorDimensions: { expected: 768, sample: 768 },
      storage: {
        bucket: 'documentos-originales',
        exists: true,
        isPrivate: true,
        fileSizeLimit: 20971520,
      },
    });
  });
});
