import { describe, expect, it } from 'vitest';
import { art } from './art';

describe('arte do estado vazio', () => {
  it('não mostra o preço R$ 12,90 na ilustração da Home', () => {
    expect(art.cameraTag).not.toContain('12,90');
    expect(art.cameraTagSm).not.toContain('12,90');
  });
});
