import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clientKey, createLimiter } from './rate-limit.ts';

test('blocks after the limit and opens again after the window', () => {
    const limiter = createLimiter(2, 1000);
    assert.equal(limiter.take('a', 0), true);
    assert.equal(limiter.take('a', 1), true);
    assert.equal(limiter.take('a', 999), false);
    assert.equal(limiter.take('b', 999), true, 'keys are independent');
    assert.equal(limiter.take('a', 1000), true);
});

test('refund gives exactly one attempt back', () => {
    const limiter = createLimiter(1, 1000);
    limiter.take('a', 0);
    limiter.refund('a');
    assert.equal(limiter.take('a', 1), true);
    assert.equal(limiter.take('a', 2), false);
});

test('uses the proxy entry and ignores forged ones', () => {
    assert.equal(clientKey('1.1.1.1, 203.0.113.7'), '203.0.113.7');
    assert.equal(clientKey(null), 'unknown');
});

test('groups IPv6 by /64', () => {
    assert.equal(clientKey('2001:db8:1:2:3:4:5:6'), '2001:db8:1:2');
    assert.equal(clientKey('2001:0db8:1:2::9'), '2001:db8:1:2');
    assert.equal(clientKey('2001:db8::1'), '2001:db8:0:0');
});
