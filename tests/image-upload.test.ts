import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../server/database.js', () => ({
  databaseConfigured: vi.fn(() => true),
  databaseFetch: vi.fn(),
}));

import { databaseFetch } from '../server/database.js';
import { consumeImageUploadSession, createImageUploadSession } from '../server/content.js';

const fetchMock = vi.mocked(databaseFetch);

describe('图片直传会话', () => {
  beforeEach(() => fetchMock.mockReset());

  it('创建绑定管理员、图片用途和格式的五分钟会话', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 201 }));
    const token = await createImageUploadSession('swiss-grid', 'ip:nano', 'image/png', 'admin');

    expect(token).toMatch(/^[0-9a-f-]{36}$/);
    const [path, init] = fetchMock.mock.calls[0]!;
    expect(path).toBe('/rest/v1/site_content');
    expect(init?.method).toBe('POST');
    const body = JSON.parse(String(init?.body));
    expect(body.id).toBe(`image-upload-${token}`);
    expect(body.payload).toMatchObject({
      styleId: 'swiss-grid',
      kind: 'ip:nano',
      mimeType: 'image/png',
      subject: 'admin',
    });
    expect(body.payload.expiresAt).toBeGreaterThan(Date.now());
  });

  it('读取后立即删除会话，过期或重放均不可用', async () => {
    const session = {
      styleId: 'swiss-grid',
      kind: 'ip:nano',
      mimeType: 'image/png',
      subject: 'admin',
      expiresAt: Date.now() + 60_000,
    };
    fetchMock
      .mockResolvedValueOnce(new Response(JSON.stringify([{ payload: session }]), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    await expect(consumeImageUploadSession('one-time')).resolves.toEqual(session);
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe('DELETE');

    fetchMock.mockReset().mockResolvedValue(new Response('[]', { status: 200 }));
    await expect(consumeImageUploadSession('one-time')).resolves.toBeNull();

    fetchMock.mockReset()
      .mockResolvedValueOnce(new Response(JSON.stringify([{ payload: { ...session, expiresAt: Date.now() - 1 } }]), { status: 200 }))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(consumeImageUploadSession('expired')).resolves.toBeNull();
  });
});
