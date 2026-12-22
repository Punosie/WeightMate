import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseConfig } from '../config.js';
import * as http from '../src/schemas/http.js';
import { emailKey } from '../src/services/groups.js';
import { milestoneOf, progressOf, trend } from '../src/services/progress.js';

const cases = JSON.parse(readFileSync(new URL('../../shared/contract-cases.json', import.meta.url), 'utf8'));

for (const name of ['createProfile', 'saveWeight', 'createGroup', 'groupGoal', 'createInvite']) {
    test(`contract: ${name}`, () => {
        cases[name].valid.forEach((c) => assert.ok(http[name].safeParse(c).success, JSON.stringify(c)));
        cases[name].invalid.forEach((c) => assert.ok(!http[name].safeParse(c).success, JSON.stringify(c)));
    });
}

test('contract: trend', () => {
    for (const { entries, last } of cases.trend) {
        const value = trend(entries.map(([date, kg]) => ({ date, kg }))).at(-1);
        assert.equal(value === undefined ? null : Number(value.toFixed(2)), last);
    }
});

test('progress stays between 0 and 100 and works in both directions', () => {
    const lose = { type: 'lose', startKg: 80, targetKg: 70 };
    assert.deepEqual([85, 80, 75, 70, 60].map((kg) => progressOf(lose, [], kg)), [0, 0, 50, 100, 100]);
    assert.equal(progressOf({ type: 'gain', startKg: 50, targetKg: 60 }, [], 55), 50);
    const steady = [['2027-01-01', 70], ['2027-01-02', 71], ['2027-01-03', 74], ['2027-01-04', 70]].map(([date, kg]) => ({ date, kg }));
    assert.equal(progressOf({ type: 'maintain', startKg: 70, targetKg: 70 }, steady, 70), 75);
    assert.deepEqual([0, 24, 25, 99, 100].map((p) => milestoneOf(lose, p)), [0, 0, 25, 75, 100]);
});

test('Gmail addresses match however they are typed', () => {
    assert.equal(emailKey('Me.era+family@GoogleMail.com'), 'meera@gmail.com');
    assert.equal(emailKey('Me.era@example.com'), 'me.era@example.com');
});

test('production refuses emulators and a missing or broken key, without printing it', () => {
    assert.throws(() => parseConfig({ NODE_ENV: 'production' }), /FIREBASE_SERVICE_ACCOUNT: is required/);
    assert.throws(() => parseConfig({ NODE_ENV: 'production', FIREBASE_AUTH_EMULATOR_HOST: 'x' }), /must not be set/);
    assert.throws(() => parseConfig({ FIREBASE_SERVICE_ACCOUNT: 'top-secret' }), (e) => /must be the JSON/.test(e.message) && !e.message.includes('top-secret'));
});
