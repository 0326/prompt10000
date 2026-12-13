import { describe, expect, it } from 'vitest';
import { requestOrigin } from '../server/origin.js';

describe('端内公开资源地址', () => {
  it('托管域名忽略内部代理的 http 协议，始终返回 HTTPS', () => {
    expect(requestOrigin({ headers: {
      host: 'example.traesite.cn',
      'x-forwarded-proto': 'http',
    } })).toBe('https://example.traesite.cn');
  });

  it('托管域名的 HTTPS 地址保持不变', () => {
    expect(requestOrigin({ headers: {
      host: 'example.traesite.cn',
      'x-forwarded-proto': 'https',
    } })).toBe('https://example.traesite.cn');
  });

  it('本地开发默认使用 HTTP', () => {
    expect(requestOrigin({ headers: { host: 'localhost:8000' } })).toBe('http://localhost:8000');
  });

  it('本地 HTTPS 代理保留协议', () => {
    expect(requestOrigin({ headers: {
      host: '127.0.0.1:8000',
      'x-forwarded-proto': 'https,http',
    } })).toBe('https://127.0.0.1:8000');
  });
});
