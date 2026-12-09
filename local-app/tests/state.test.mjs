import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml, findDocuments, loadState, normalize, resolveLocal } from '../src/state.js';

test('Vietnamese search ignores accents and ranks title matches ahead of body-only matches', () => {
  assert.equal(normalize('ĐẮK LẮK · dữ liệu'), 'dak lak · du lieu');
  assert.equal(normalize('Café'), normalize('Cafe\u0301'));
  const docs = [
    { id: 'body', title: 'Modeling', content: 'Làm sạch dữ liệu ngày tháng' },
    { id: 'title', title: 'Dữ liệu sạch', content: 'Chuẩn hóa ngày tháng' },
    { id: 'other', title: 'Kafka', content: 'Event log' },
  ];
  assert.deepEqual(findDocuments(docs, '  du LIEU  ').map(doc => doc.id), ['title', 'body']);
  assert.deepEqual(findDocuments(docs, 'du lieu ngay').map(doc => doc.id), ['title', 'body']);
  assert.deepEqual(findDocuments(docs, 'du lieu spark'), []);
  assert.deepEqual(findDocuments(docs, ' \t '), []);
  assert.equal(docs[0].id, 'body');
});

test('saved browser state tolerates malformed JSON, invalid shapes and unavailable storage', () => {
  const store = raw => ({ getItem: key => { assert.equal(key, 'de-atlas-state'); return raw; } });
  for (const raw of [null, '{broken', 'null', 'false', '42', '[]']) {
    const state = loadState(store(raw));
    assert.deepEqual([...state.read], []);
    assert.equal(state.last, '');
    assert.equal(state.theme, 'dark');
  }
  const saved = loadState(store(JSON.stringify({ read: ['a.md', 7, null, 'a.md', 'b.md'], last: 'b.md', theme: 'light' })));
  assert.deepEqual([...saved.read], ['a.md', 'b.md']);
  assert.equal(saved.last, 'b.md');
  assert.equal(saved.theme, 'light');
  const invalid = loadState(store('{"read":{},"last":15,"theme":"invalid"}'));
  assert.deepEqual([...invalid.read], []);
  assert.equal(invalid.last, '');
  assert.equal(invalid.theme, 'dark');
  assert.deepEqual([...loadState({ getItem() { throw new Error('blocked'); } }).read], []);
});

test('document references resolve relative paths and Unicode fragments without accepting external schemes', () => {
  const id = '01_Foundation/03_API/manual/README.md';
  assert.deepEqual(resolveLocal(id, '02_crawling_and_source_collection.md'), {
    path: '01_Foundation/03_API/manual/02_crawling_and_source_collection.md', fragment: '',
  });
  assert.deepEqual(resolveLocal(id, '../../../DE_Hub/README.md#lu%E1%BB%93ng-d%E1%BB%AF-li%E1%BB%87u'), {
    path: 'DE_Hub/README.md', fragment: 'luồng-dữ-liệu',
  });
  assert.deepEqual(resolveLocal(id, '#m%E1%BB%A5c-1'), { path: id, fragment: 'mục-1' });
  for (const href of ['https://example.com/a', '//example.com/a', 'javascript:alert(1)', 'JaVaScRiPt:alert(1)', '\n javascript:alert(1)', 'data:text/html,test', 'mailto:person@example.com', 'file:///C:/private', '%']) {
    assert.equal(resolveLocal(id, href), null, href);
  }
  // A percent-encoded scheme-shaped filename remains a local path; the reader only links indexed document IDs.
  const encoded = resolveLocal(id, '%6aavascript:alert(1)');
  assert.equal(encoded.path, '01_Foundation/03_API/manual/javascript:alert(1)');
  assert.equal(encoded.fragment, '');
  assert.equal(resolveLocal(id, 'https:%2f%2fexample.com').path, '01_Foundation/03_API/manual///example.com');
  assert.equal(escapeHtml('<img src=x onerror="bad">&\''), '&lt;img src=x onerror=&quot;bad&quot;&gt;&amp;&#39;');
});
