const test = require('node:test');
const assert = require('node:assert/strict');

const pricing = require('../lib/pricing');
const invoice = require('../lib/invoice');

test('CURRENT BEHAVIOUR: order totals apply coupon to subtotal before HSN GST', () => {
  const items = [
    { id: 6, name: 'A2 Gir Cow Ghee 500ml', hsn: '0405', price: 450, qty: 2 },
    { id: 9, name: 'Filter Coffee Decoction Blend 500g', hsn: '0901', price: 310, qty: 1 }
  ];

  assert.deepEqual(pricing.computeTotals(items, 'WELCOME'), {
    subtotal: 1210,
    discount: 60.5,
    taxable: 1149.5,
    tax: 155.61,
    cgst: 77.81,
    sgst: 77.8,
    total: 1305.11,
    lines: [
      { id: 6, name: 'A2 Gir Cow Ghee 500ml', hsn: '0405', gstPercent: 12, gross: 900, discount: 45, taxable: 855, tax: 102.6, net: 957.6 },
      { id: 9, name: 'Filter Coffee Decoction Blend 500g', hsn: '0901', gstPercent: 18, gross: 310, discount: 15.5, taxable: 294.5, tax: 53.01, net: 347.51 }
    ]
  });
});

test('invoice figures match the HSN tax and coupon charged on an order', () => {
  const order = {
    id: 1006,
    subtotal: 1210,
    discount: 60.5,
    tax: 155.61,
    coupon: 'WELCOME',
    total: 1305.11,
    items: [
      { id: 6, name: 'A2 Gir Cow Ghee 500ml', sku: 'DRY-001', hsn: '0405', price: 450, qty: 2 },
      { id: 9, name: 'Filter Coffee Decoction Blend 500g', sku: 'BEV-002', hsn: '0901', price: 310, qty: 1 }
    ]
  };

  assert.deepEqual(invoice.computeInvoiceFigures(order), {
    subtotal: 1210,
    discount: 60.5,
    tax: 155.61,
    cgst: 77.81,
    sgst: 77.8,
    total: 1305.11,
    rows: [
      { name: 'A2 Gir Cow Ghee 500ml', sku: 'DRY-001', hsn: '0405', qty: 2, price: 450, gstPercent: 12, line: 900, lineTax: 102.6 },
      { name: 'Filter Coffee Decoction Blend 500g', sku: 'BEV-002', hsn: '0901', qty: 1, price: 310, gstPercent: 18, line: 310, lineTax: 53.01 }
    ]
  });
});

test('invoice does not show a reconciliation notice when its figures match the billed order', () => {
  const html = invoice.render({
    id: 1006,
    date: '18/02/2022',
    customer: 'Meera Joshi',
    paymentMode: 'khata',
    coupon: 'WELCOME',
    subtotal: 1210,
    discount: 60.5,
    tax: 155.61,
    total: 1305.11,
    items: [
      { name: 'A2 Gir Cow Ghee 500ml', sku: 'DRY-001', hsn: '0405', price: 450, qty: 2 },
      { name: 'Filter Coffee Decoction Blend 500g', sku: 'BEV-002', hsn: '0901', price: 310, qty: 1 }
    ]
  });

  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
  assert.match(html, /GST Amt/);
  assert.match(html, /1305\.11/);
});
