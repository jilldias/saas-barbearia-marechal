import { describe, expect, it } from 'vitest'
import { canSubmitBooking, isValidCustomerName } from './bookingValidation'

describe('isValidCustomerName', () => {
  it('rejects empty and numeric-only names', () => {
    expect(isValidCustomerName('   ')).toBe(false)
    expect(isValidCustomerName('12345')).toBe(false)
    expect(isValidCustomerName(' ١٢٣ ')).toBe(false)
  })

  it('accepts a single name and names with accents', () => {
    expect(isValidCustomerName('Jijo')).toBe(true)
    expect(isValidCustomerName('João da Silva')).toBe(true)
  })
})

describe('canSubmitBooking', () => {
  const completeBooking = {
    hasService: true,
    date: '2026-07-20',
    time: '10:30',
    name: 'Jijo',
    phone: '(11) 99999-9999',
    isSubmitting: false,
    isLoadingSlots: false,
  }

  it('enables submission when all booking fields are valid', () => {
    expect(canSubmitBooking(completeBooking)).toBe(true)
  })

  it.each([
    ['service', { hasService: false }],
    ['date', { date: '' }],
    ['time', { time: '' }],
    ['name', { name: '12345' }],
    ['phone', { phone: '1234567' }],
    ['submission in progress', { isSubmitting: true }],
    ['availability loading', { isLoadingSlots: true }],
  ])('blocks submission when %s is invalid or pending', (_reason, override) => {
    expect(canSubmitBooking({ ...completeBooking, ...override })).toBe(false)
  })
})
