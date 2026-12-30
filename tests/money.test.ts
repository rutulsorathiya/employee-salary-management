import { test } from 'node:test'
import assert from 'node:assert/strict'
import { money } from '../apps/web/src/services/money.ts'

test('format salary in major units with currency-specific grouping', () => {
  assert.equal(money('150000000', 'INR'), 'INR 15,00,000')
  assert.equal(money('1000010', 'GBP'), 'GBP 10,000.10')
  assert.equal(money('900719925474099301', 'USD'), 'USD 9,007,199,254,740,993.01')
})
test('zero pay is distinct from missing statistics', () => {
  assert.equal(money('0', 'EUR'), 'EUR 0')
  assert.equal(money(null, 'EUR'), '—')
})
