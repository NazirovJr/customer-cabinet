import { resolveDataSource } from './dataSource';

const q = (s: string) => new URLSearchParams(s);

describe('resolveDataSource', () => {
  it('по умолчанию static', () => {
    expect(resolveDataSource({}, q(''))).toBe('static');
  });
  it('берёт значение из env', () => {
    expect(resolveDataSource({ VITE_DATA_SOURCE: 'api' }, q(''))).toBe('api');
  });
  it('query переопределяет env', () => {
    expect(resolveDataSource({ VITE_DATA_SOURCE: 'api' }, q('source=static'))).toBe('static');
    expect(resolveDataSource({}, q('source=api'))).toBe('api');
  });
  it('игнорирует неизвестные значения', () => {
    expect(resolveDataSource({ VITE_DATA_SOURCE: 'x' }, q('source=y'))).toBe('static');
  });
});
