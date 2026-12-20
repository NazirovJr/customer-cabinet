import { describe, expect, it } from 'vitest';
import { SHARED_PACKAGE } from './index';

describe('@gector/shared', () => {
  it('экспортирует имя пакета', () => {
    expect(SHARED_PACKAGE).toBe('@gector/shared');
  });
});
