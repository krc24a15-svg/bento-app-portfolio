import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isCrossSiteWrite } from '../lib/sameOrigin.ts';
import { clientAddress, createMissLimiter } from '../lib/rateLimit.ts';

const h = (init: Record<string, string>) => new Headers(init);

describe('isCrossSiteWrite（ほかのサイトからの書き込み）', () => {
  it('同じサイトからの書き込みは通す', () => {
    assert.equal(
      isCrossSiteWrite('POST', h({ origin: 'http://school.example:3000', host: 'school.example:3000' })),
      false
    );
  });

  it('ほかのサイトからの書き込みは断る（POST・PATCH・DELETE）', () => {
    const headers = h({ origin: 'https://evil.example', host: 'school.example' });
    for (const method of ['POST', 'PATCH', 'DELETE', 'put']) {
      assert.equal(isCrossSiteWrite(method, headers), true, method);
    }
  });

  it('読むだけ（GET）は Origin が違っても止めない', () => {
    assert.equal(
      isCrossSiteWrite('GET', h({ origin: 'https://evil.example', host: 'school.example' })),
      false
    );
  });

  it('ポート番号が違えば、別のサイトとして扱う', () => {
    assert.equal(
      isCrossSiteWrite('POST', h({ origin: 'http://school.example:4000', host: 'school.example:3000' })),
      true
    );
  });

  it('前に別のサーバーを置いたときは x-forwarded-host と比べる', () => {
    const headers = h({
      origin: 'https://bento.example',
      host: '127.0.0.1:3000',
      'x-forwarded-host': 'bento.example',
    });
    assert.equal(isCrossSiteWrite('POST', headers), false);
  });

  it('Origin が null（住所として読めない）なら断る', () => {
    assert.equal(isCrossSiteWrite('POST', h({ origin: 'null', host: 'school.example' })), true);
  });

  it('Origin が無くても、Sec-Fetch-Site が cross-site なら断る', () => {
    assert.equal(isCrossSiteWrite('POST', h({ 'sec-fetch-site': 'cross-site', host: 'a' })), true);
    assert.equal(isCrossSiteWrite('POST', h({ 'sec-fetch-site': 'same-origin', host: 'a' })), false);
  });

  it('どちらも無い（curl や定期実行）は通す', () => {
    assert.equal(isCrossSiteWrite('POST', h({ host: 'school.example' })), false);
  });
});

describe('createMissLimiter（外れた番号の種類で止める）', () => {
  const WINDOW = 10 * 60 * 1000;

  it('上限の種類まで外れたら止め、時間が過ぎたら解く', () => {
    const limiter = createMissLimiter({ limit: 3, windowMs: WINDOW });
    const t = 1_000_000;

    limiter.recordMiss('ip', '0901', t);
    limiter.recordMiss('ip', '0902', t);
    assert.equal(limiter.blockedFor('ip', t), null);

    limiter.recordMiss('ip', '0903', t);
    assert.equal(limiter.blockedFor('ip', t), WINDOW / 1000);
    assert.equal(limiter.blockedFor('ip', t + WINDOW - 1000), 1);
    assert.equal(limiter.blockedFor('ip', t + WINDOW), null);
  });

  it('同じ番号が何度外れても1つと数える（まだ注文していない生徒の自動更新）', () => {
    const limiter = createMissLimiter({ limit: 3, windowMs: WINDOW });
    for (let i = 0; i < 100; i++) limiter.recordMiss('ip', '09012345678', i * 10_000);
    assert.equal(limiter.blockedFor('ip', 100 * 10_000), null);
  });

  it('住所ごとに別々に数える', () => {
    const limiter = createMissLimiter({ limit: 2, windowMs: WINDOW });
    limiter.recordMiss('a', '1', 0);
    limiter.recordMiss('a', '2', 0);
    assert.notEqual(limiter.blockedFor('a', 0), null);
    assert.equal(limiter.blockedFor('b', 0), null);
  });
});

describe('clientAddress（送り主の住所）', () => {
  it('x-forwarded-for は最後の住所を使う（先頭は送り主が書き換えられる）', () => {
    assert.equal(clientAddress(h({ 'x-forwarded-for': '1.1.1.1, 10.0.0.5' })), '10.0.0.5');
  });

  it('無ければ x-real-ip、それも無ければ unknown', () => {
    assert.equal(clientAddress(h({ 'x-real-ip': '10.0.0.9' })), '10.0.0.9');
    assert.equal(clientAddress(h({})), 'unknown');
  });
});
