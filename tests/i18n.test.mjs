// Run with: node --test tests/i18n.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MESSAGES, SUPPORTED_LANGS, resolveInitialLang, setLang, getLang, t } from '../js/modules/i18n.js';

const placeholders = (text) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

test('all supported locales share the exact same non-empty key set and placeholders', () => {
    const baseKeys = Object.keys(MESSAGES.en).sort();
    for (const lang of SUPPORTED_LANGS) {
        const table = MESSAGES[lang];
        assert.ok(table, `missing locale ${lang}`);
        assert.deepEqual(Object.keys(table).sort(), baseKeys, `key mismatch for ${lang}`);
        for (const key of baseKeys) {
            assert.equal(typeof table[key], 'string', `${lang}.${key} must be a string`);
            assert.ok(table[key].trim().length > 0, `${lang}.${key} must not be empty`);
            assert.deepEqual(placeholders(table[key]), placeholders(MESSAGES.en[key]), `placeholder mismatch for ${lang}.${key}`);
        }
    }
});

test('every data-i18n key referenced in index.html exists in MESSAGES', () => {
    const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    const keys = [...html.matchAll(/data-i18n(?:-(?:aria|title))?="([^"]+)"/g)].map((m) => m[1]);
    assert.ok(keys.length > 0);
    for (const key of keys) {
        assert.ok(key in MESSAGES.en, `missing key from index.html: ${key}`);
    }
});

test('every t() key referenced in content.js and terminal-input.js exists in MESSAGES', () => {
    const files = ['../js/modules/content.js', '../js/modules/terminal-input.js'];
    for (const file of files) {
        const src = fs.readFileSync(new URL(file, import.meta.url), 'utf8');
        const keys = [...src.matchAll(/\bt\(\s*'([^']+)'/g)].map((m) => m[1]);
        assert.ok(keys.length > 0, `expected t() calls in ${file}`);
        for (const key of keys) {
            assert.ok(key in MESSAGES.en, `missing key from ${file}: ${key}`);
        }
    }
});

test('resolveInitialLang honors query > storage > browser languages > en fallback', () => {
    assert.equal(resolveInitialLang({ search: '?lang=ja', storage: 'ko', languages: ['en-US'] }), 'ja');
    assert.equal(resolveInitialLang({ search: '?lang=KO', storage: 'en', languages: ['ja-JP'] }), 'ko');
    assert.equal(resolveInitialLang({ search: '?lang=fr', storage: 'ja', languages: ['ko-KR'] }), 'ja');
    assert.equal(resolveInitialLang({ search: '', storage: null, languages: ['ko-KR', 'en-US'] }), 'ko');
    assert.equal(resolveInitialLang({ search: '', storage: null, languages: ['ja'] }), 'ja');
    assert.equal(resolveInitialLang({ search: '', storage: null, languages: ['fr-FR', 'en-US'] }), 'en');
    assert.equal(resolveInitialLang({ search: '', storage: null, languages: ['de-DE'] }), 'en');
    assert.equal(resolveInitialLang({ search: '', storage: null, languages: [] }), 'en');
});

test('setLang and t interpolate variables cleanly and reject unknown locales', () => {
    assert.equal(setLang('ko', { notify: false }), true);
    assert.equal(getLang(), 'ko');
    assert.equal(t('about.expAndroid', { years: 9 }), 'Android 앱 개발 경력 9년+');
    assert.equal(setLang('ja', { notify: false }), true);
    assert.equal(t('home.subtitle', { age: 'v34.1' }), 'ソフトウェアエンジニア v34.1');
    assert.equal(setLang('xx', { notify: false }), false);
    assert.equal(getLang(), 'ja');
    assert.equal(setLang('en', { notify: false }), true);
    assert.match(t('cmd.skyStatus', { time: '18:00', phase: t('sky.sunset'), held: '', sunrise: '07:30', sunset: '17:15' }), /KST: sunset\nSunrise 07:30, sunset 17:15/);
});

test('no removed AI-slop phrases remain in index.html or i18n messages', () => {
    const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
    const corpus = [
        html,
        ...SUPPORTED_LANGS.flatMap((lang) => Object.values(MESSAGES[lang]))
    ].join('\n');

    const banned = [
        /elegant solutions/i,
        /digital experiences that matter/i,
        /building elegant mobile/i,
        /immersive virtual reality/i,
        /for game enhancement/i,
        /growing practical familiarity/i,
        /hands-on learning and experimentation/i,
        /grounded in software development/i,
        /strong foundation in oop/i,
        /co-create cryptic object narratives/i,
        /helps maximize profits/i,
        /우아한 솔루션/,
        /의미 있는 디지털 경험/,
        /몰입감 넘치는/,
        /エレガントなソリューション/,
        /価値あるデジタル体験/,
        /没入感のある/
    ];
    for (const pattern of banned) {
        assert.doesNotMatch(corpus, pattern, `AI slop phrase found: ${pattern}`);
    }
});
