import { describe, expect, it } from 'vitest';
import { STYLE_ITEMS } from '../shared/catalog.js';
import {
  buildInspirationPool,
  getInspirationPage,
  inspirationPageSchema,
  mergeInspirationItems,
} from '../shared/inspiration.js';

const styles = STYLE_ITEMS.slice(0, 3).map((style, index) => (
  index === 1 ? { ...style, ipImage: null } : style
));

describe('灵感库分页', () => {
  it('每条灵感使用稳定唯一 key，不循环复制数据', () => {
    const pool = buildInspirationPool(styles);
    expect(pool).toHaveLength(5);
    expect(new Set(pool.map((item) => item.key)).size).toBe(pool.length);
    expect(buildInspirationPool(styles).map((item) => item.key)).toEqual(pool.map((item) => item.key));
  });

  it('由接口返回总数、下一页偏移和到底状态', () => {
    const first = getInspirationPage(styles, 0, 2);
    const second = getInspirationPage(styles, first.nextOffset!, 2);
    const last = getInspirationPage(styles, second.nextOffset!, 2);

    expect(first.total).toBe(5);
    expect(inspirationPageSchema.parse(first)).toEqual(first);
    expect(first.nextOffset).toBe(2);
    expect(second.nextOffset).toBe(4);
    expect(last.items).toHaveLength(1);
    expect(last.hasMore).toBe(false);
    expect(last.nextOffset).toBeNull();

    const items = mergeInspirationItems(mergeInspirationItems(first.items, second.items), last.items);
    expect(items).toHaveLength(first.total);
    expect(new Set(items.map((item) => item.key)).size).toBe(first.total);
  });

  it('重复响应或越界分页不会追加重复卡片', () => {
    const first = getInspirationPage(styles, 0, 2);
    const second = getInspirationPage(styles, first.nextOffset!, 2);
    const merged = mergeInspirationItems(first.items, [...first.items, ...second.items]);

    expect(merged.map((item) => item.key)).toEqual([...first.items, ...second.items].map((item) => item.key));
    expect(getInspirationPage(styles, 99, 2)).toMatchObject({ items: [], total: 5, hasMore: false, nextOffset: null });
  });

  it('纳入各模型已上传的样图，并保留模型与主体信息', () => {
    const style = {
      ...styles[0]!,
      modelImages: {
        seedream: { seed: '/images/style/ip:seedream:seed' },
        gpt: {
          seed: '/images/style/ip:gpt:seed',
          trae: '/images/style/ip:gpt:trae',
        },
        nano: { seed: '/images/style/ip:nano:seed' },
      },
    };
    const pool = buildInspirationPool([style]);

    expect(pool).toHaveLength(5);
    expect(pool.filter((item) => item.model === 'seedream' && item.subject === 'seed')).toEqual([
      expect.objectContaining({ image: '/images/style/ip:seedream:seed' }),
    ]);
    expect(pool).toEqual(expect.arrayContaining([
      expect.objectContaining({ model: 'gpt', subject: 'seed', image: '/images/style/ip:gpt:seed' }),
      expect.objectContaining({ model: 'gpt', subject: 'trae', image: '/images/style/ip:gpt:trae' }),
      expect.objectContaining({ model: 'nano', subject: 'seed', image: '/images/style/ip:nano:seed' }),
    ]));
    expect(new Set(pool.map((item) => item.key)).size).toBe(pool.length);
    expect(inspirationPageSchema.parse(getInspirationPage([style], 0, 10)).items).toEqual(pool);
  });
});
