const test = require('node:test');
const assert = require('node:assert/strict');

const pricing = require('../lib/pricing');
const invoice = require('../lib/invoice');

test('invoice uses checkout HSN GST and matches the billed total', () => {
  const items = [{ id: 1, name: 'Rice', sku: 'RICE', hsn: '1006', price: 100, qty: 1 }];
  const billed = pricing.computeTotals(items, '');
  const order = { id: 7, items, total: billed.total };
  const invoiced = invoice.computeInvoiceFigures(order);

  assert.equal(billed.tax, 5);
  assert.equal(billed.total, 105);
  assert.equal(invoiced.rows[0].gstPercent, 5);
  assert.equal(invoiced.tax, billed.tax);
  assert.equal(invoiced.total, billed.total);

  const html = invoice.render(order);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
  assert.match(html, /GST %<\/th><th class="r">GST Amt/);
  assert.match(html, /<td class="r">₹5\.00<\/td>/);
  assert.match(html, /Invoice Total<\/td><td class="r">₹105\.00/);
});

test('invoice matches checkout discount and GST figures for a valid coupon', () => {
  const items = [{ id: 2, name: 'Tea', hsn: '0902', price: 1000, qty: 1 }];
  const billed = pricing.computeTotals(items, 'SAVE10');
  const invoiced = invoice.computeInvoiceFigures({ items, coupon: 'SAVE10' });

  assert.equal(billed.discount, 100);
  assert.equal(billed.tax, 162);
  assert.equal(billed.total, 1062);
  assert.equal(invoiced.tax, billed.tax);
  assert.equal(invoiced.discount, billed.discount);
  assert.equal(invoiced.total, billed.total);
});

test('invoice does not apply a coupon rejected by checkout minimum', () => {
  const items = [{ id: 3, name: 'Soap', hsn: '3401', price: 100, qty: 1 }];
  const billed = pricing.computeTotals(items, 'FLAT50');
  const invoiced = invoice.computeInvoiceFigures({ items, coupon: 'FLAT50' });

  assert.equal(billed.discount, 0);
  assert.equal(billed.total, 118);
  assert.equal(invoiced.discount, billed.discount);
  assert.equal(invoiced.total, billed.total);
});
