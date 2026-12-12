export type BookingSubmission = {
  hasService: boolean
  date: string
  time: string
  name: string
  phone: string
  isSubmitting: boolean
  isLoadingSlots: boolean
}

export function isValidCustomerName(name: string) {
  const normalizedName = name.trim()
  return normalizedName.length > 0 && !/^[\p{N}\s]+$/u.test(normalizedName)
}

export function canSubmitBooking({
  hasService,
  date,
  time,
  name,
  phone,
  isSubmitting,
  isLoadingSlots,
}: BookingSubmission) {
  return hasService
    && Boolean(date)
    && Boolean(time)
    && isValidCustomerName(name)
    && phone.replace(/\D/g, '').length >= 8
    && !isSubmitting
    && !isLoadingSlots
}
