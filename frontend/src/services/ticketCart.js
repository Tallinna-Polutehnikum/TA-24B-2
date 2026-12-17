import { ref } from 'vue'

const STORAGE_KEY = 'bradar-ticket-cart'

function isCartBooking(value) {
  return value
    && typeof value.id === 'string'
    && value.movie
    && value.screening
    && Array.isArray(value.seats)
    && value.seats.length > 0
    && Number.isFinite(Number(value.totalPrice))
}

function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(saved) ? saved.filter(isCartBooking) : []
  } catch {
    return []
  }
}

export const ticketCart = ref(readCart())

function persistCart(nextCart) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextCart))
  ticketCart.value = nextCart
}

export function addTicketToCart(booking) {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`
  const item = { ...booking, id }
  persistCart([...ticketCart.value, item])
  return item
}

export function removeTicketFromCart(id) {
  persistCart(ticketCart.value.filter(item => item.id !== id))
}

export function clearTicketCart() {
  persistCart([])
}
