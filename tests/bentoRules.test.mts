import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isGroupCode,
  parsePrice,
  storageObjectPath,
} from '../app/admin/api/bentos/_lib/bentoRules.ts';

describe('parsePrice（値段の読み方）', () => {
  it('0円以上の数は、小数を切り捨てて受け付ける', () => {
    assert.equal(parsePrice(400), 400);
    assert.equal(parsePrice('450'), 450);
    assert.equal(parsePrice(450.7), 450);
    assert.equal(parsePrice(0), 0);
  });

  it('マイナス・文字・無限大は断る', () => {
    assert.equal(parsePrice(-1), null);
    assert.equal(parsePrice('abc'), null);
    assert.equal(parsePrice(Infinity), null);
    assert.equal(parsePrice(undefined), null);
  });
});

describe('isGroupCode（献立のグループ）', () => {
  it('A〜E だけを受け付ける', () => {
    for (const g of ['A', 'B', 'C', 'D', 'E']) assert.equal(isGroupCode(g), true, g);
    for (const g of ['F', 'a', '', 'AB']) assert.equal(isGroupCode(g), false, g);
  });
});

describe('storageObjectPath（消す写真のファイル名）', () => {
  it('写真置き場の公開URLから、ファイル名を取り出す', () => {
    assert.equal(
      storageObjectPath(
        'https://example.supabase.co/storage/v1/object/public/bento-images/bento-1-170000.jpg?v=2'
      ),
      'bento-1-170000.jpg'
    );
  });

  it('public/ の静的ファイルや空の値は、消す対象にしない', () => {
    assert.equal(storageObjectPath('/images/a1.jpg'), null);
    assert.equal(storageObjectPath(null), null);
    assert.equal(storageObjectPath('https://example.supabase.co/storage/v1/object/public/bento-images/'), null);
  });
});
