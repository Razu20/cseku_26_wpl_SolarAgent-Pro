import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { translate } from './translate';
import { LocaleElement, LocaleProvider } from './LocaleProvider';

test('translates navigation, validation and dynamic messages while preserving unknown content and identifiers', () => {
  assert.equal(translate('About us', 'bn'), 'আমাদের সম্পর্কে');
  assert.equal(translate('  Contact us  ', 'bn'), '  যোগাযোগ করুন  ');
  assert.equal(translate('pending', 'bn'), 'অপেক্ষমাণ');
  assert.equal(translate('Estimated total: ৳150,000', 'bn'), 'আনুমানিক মোট: ৳১৫০,০০০');
  assert.equal(translate('Order ORD-123 placed. Track its progress in Orders.', 'bn'), 'অর্ডার ORD-123 করা হয়েছে। অর্ডার তালিকায় অগ্রগতি দেখুন।');
  assert.equal(translate('Set a quantity from 1 to 100 for Ceiling fan.', 'bn'), 'সিলিং ফ্যান-এর পরিমাণ ১ থেকে ১০০ দিন।');
  assert.equal(translate('Package selected for this recommendation.', 'bn'), 'এই সুপারিশের জন্য প্যাকেজটি নির্বাচন করা হয়েছে।');
  assert.equal(translate('Unable to create the project.', 'bn'), 'প্রকল্প তৈরি করা যায়নি।');
  assert.equal(translate('Customer project AC-102', 'bn'), 'Customer project AC-102');
  assert.equal(translate('Estimated total: ৳150,000', 'en'), 'Estimated total: ৳150,000');
});

test('translated selects keep their original explicit and implicit API values', () => {
  const markup = renderToStaticMarkup(React.createElement(LocaleProvider, { initialLocale: 'bn', children: React.createElement(LocaleElement, { as: 'select', defaultValue: 'Dhaka', children: [
    React.createElement(LocaleElement, { as: 'option', key: 'implicit', children: 'Dhaka' }),
    React.createElement(LocaleElement, { as: 'option', key: 'explicit', value: 'wind', children: 'Wind' }),
  ] }) }));
  assert.match(markup, /value="Dhaka" selected="">ঢাকা/);
  assert.match(markup, /value="wind">বায়ু/);
});

test('translated fields retain entered content and accessible labels', () => {
  const markup = renderToStaticMarkup(React.createElement(LocaleProvider, { initialLocale: 'bn', children: React.createElement(LocaleElement, { as: 'input', placeholder: 'Full name', 'aria-label': 'Customer name', defaultValue: 'Client 123', name: 'customerName' }) }));
  assert.match(markup, /placeholder="পূর্ণ নাম"/);
  assert.match(markup, /aria-label="গ্রাহকের নাম"/);
  assert.match(markup, /value="Client 123"/);
  assert.match(markup, /name="customerName"/);
});

test('provides Bangla names for every selectable Bangladesh location', async () => {
  const { BANGLADESH_DIVISIONS, BANGLADESH_DISTRICTS } = await import('../data/bangladeshLocations');
  const names = new Set([...BANGLADESH_DIVISIONS, ...Object.values(BANGLADESH_DISTRICTS).flatMap(district => [district.name, ...district.upazilas])]);
  for (const name of names) assert.notEqual(translate(name, 'bn'), name, name);
});
