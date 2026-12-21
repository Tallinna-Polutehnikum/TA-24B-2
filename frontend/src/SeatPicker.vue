<script setup>
import './SeatPicker.css';
import { computed, ref, watch, onMounted, onUnmounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { getAssetUrl, getMovie, getMovieScreenings, getScreeningSeats, updateScreeningSeats } from './services/api'
import banner from './assets/banners/banner1.jpg'
import poster1 from './assets/posters/poster1.jpg'
import poster2 from './assets/posters/poster2.jpg'
import poster3 from './assets/posters/poster3.jpg'
import poster4 from './assets/posters/poster4.jpg'
import poster5 from './assets/posters/poster5.jpg'
import poster6 from './assets/posters/poster6.jpg'

const props = defineProps({
  movie: { type: Object, default: null },
  movies: { type: Array, default: () => [] }
})

const emit = defineEmits(['close', 'checkout'])
const { t, locale } = useI18n({ useScope: 'global' })
const movieSearchQuery = ref('')
const rows = 7
const seatsPerRow = 10
const vipSeats = 6
const seatRows = [...Array.from({ length: rows }, (_, index) => index + 1), 0]
const posters = [poster1, poster2, poster3, poster4, poster5, poster6]
const selectedMovie = ref(props.movie)
const selectedCinema = ref('')
const selectedDate = ref('')
const selectedScreeningId = ref('')
const selectedSeats = ref([])
const canEditSeats = import.meta.env.DEV
const editorOpen = ref(false)
const loadingSeats = ref(false)
const savingSeats = ref(false)
const seatError = ref('')
const serverOccupied = ref(null)
const clearedGeneratedSeats = ref(new Set())
const currentTime = ref(new Date())
const movieScreenings = ref([])
const loadingScreenings = ref(false)
const screeningError = ref('')

const matchingMovies = computed(() => {
  const query = movieSearchQuery.value.trim().toLocaleLowerCase()
  return props.movies.filter(movie => !query || String(movie.title || '').toLocaleLowerCase().includes(query))
})

let latestRequest = 0
let latestScreeningsRequest = 0
let clockInterval = null

const screenings = computed(() => movieScreenings.value.filter(screening => new Date(screening.startsAt).getTime() > currentTime.value.getTime()))
const cinemas = computed(() => [...new Map(
  screenings.value.map(screening => [screening.building, {
    name: screening.building,
    city: screening.city,
    address: screening.address
  }])
).values()])
const cinemaScreenings = computed(() => screenings.value
  .filter(screening => screening.building === selectedCinema.value)
  .sort((first, second) => new Date(first.startsAt) - new Date(second.startsAt)))
const formattedCurrentDate = computed(() => {
  const date = currentTime.value
  return new Intl.DateTimeFormat(locale.value, {
    weekday: 'short',
    day: 'numeric',
    month: 'long'
  }).format(date)
})
const formattedCurrentTime = computed(() => new Intl.DateTimeFormat(locale.value, {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
}).format(currentTime.value))

onMounted(() => {
  clockInterval = setInterval(() => {
    currentTime.value = new Date()
  }, 1000)
})

onUnmounted(() => {
  if (clockInterval !== null) {
    clearInterval(clockInterval)
  }
})

function getDateKey(value) {
  const date = new Date(value)
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

function isPrimeTime(screening) {
  const date = new Date(screening.startsAt)
  const minutes = date.getHours() * 60 + date.getMinutes()
  return minutes >= 18 * 60 && minutes <= 22 * 60
}

const dates = computed(() => [...new Set(cinemaScreenings.value.map(screening => getDateKey(screening.startsAt)))])
const dateScreenings = computed(() => cinemaScreenings.value.filter(
  screening => getDateKey(screening.startsAt) === selectedDate.value
))
const selectedScreening = computed(() => dateScreenings.value.find(
  screening => String(screening.id) === String(selectedScreeningId.value)
))
const generatedOccupiedSeats = computed(() => {
  if (!selectedScreening.value) return new Set()

  let seed = Math.imul(Number(selectedScreening.value.id) || 1, 2654435761) >>> 0
  const count = 9 + (seed % 15)
  const seats = new Set()
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 0x100000000
  }
  const rowOrder = Array.from({ length: rows }, (_, index) => index + 1)

  for (let index = rowOrder.length - 1; index > 0; index -= 1) {
    const otherIndex = Math.floor(random() * (index + 1))
    const row = rowOrder[index]
    rowOrder[index] = rowOrder[otherIndex]
    rowOrder[otherIndex] = row
  }

  const singleSeats = new Set()
  const placeBlock = (length, isolated = false) => {
    const candidates = []

    for (const row of rowOrder) {
      for (let firstSeat = 1; firstSeat <= seatsPerRow - length + 1; firstSeat += 1) {
        const blockSeats = Array.from({ length }, (_, index) => `${row}-${firstSeat + index}`)
        if (blockSeats.some(seat => seats.has(seat))) continue

        const touchesSingle = blockSeats.some(seat => {
          const [blockRow, blockSeat] = seat.split('-').map(Number)
          return singleSeats.has(`${blockRow}-${blockSeat - 1}`)
            || singleSeats.has(`${blockRow}-${blockSeat + 1}`)
        })
        if (touchesSingle) continue

        if (isolated) {
          const leftSeat = firstSeat - 1
          const rightSeat = firstSeat + length
          if (seats.has(`${row}-${leftSeat}`) || seats.has(`${row}-${rightSeat}`)) continue
        }

        candidates.push({ row, firstSeat })
      }
    }

    if (candidates.length === 0) return false

    const { row, firstSeat } = candidates[Math.floor(random() * candidates.length)]
    for (let seat = firstSeat; seat < firstSeat + length; seat += 1) {
      const key = `${row}-${seat}`
      seats.add(key)
      if (isolated) singleSeats.add(key)
    }

    return true
  }

  const singleCount = Math.max(2, Math.floor(count / 5))
  for (let index = 0; index < singleCount; index += 1) {
    placeBlock(1, true)
  }

  const hasPair = count > 12 && random() < 0.2 && placeBlock(2)
  let remaining = count - singleCount - (hasPair ? 2 : 0)

  while (remaining > 0) {
    let blockLength = Math.min(remaining, 3 + Math.floor(random() * 2))
    while (blockLength > 0 && !placeBlock(blockLength)) {
      blockLength -= 1
    }
    remaining -= blockLength
  }

  return seats
})

const occupiedSeats = computed(() => {
  const generatedSeats = [...generatedOccupiedSeats.value]
    .filter(seat => !clearedGeneratedSeats.value.has(seat))
  return new Set([...generatedSeats, ...(serverOccupied.value ?? [])])
})

async function fetchScreeningSeats() {
  const id = selectedScreening.value?.id
  const request = ++latestRequest

  serverOccupied.value = null
  seatError.value = ''

  if (!id) {
    loadingSeats.value = false
    return
  }

  loadingSeats.value = true
  try {
    const data = await getScreeningSeats(id)

    if (request === latestRequest) {
      serverOccupied.value = data.blockedSeats
    }
  } catch (error) {
    if (request === latestRequest) {
      seatError.value = t('text.error-could-not-load-seats')
    }
  } finally {
    if (request === latestRequest) {
      loadingSeats.value = false
    }
  }
}

async function saveBlockedSeats(next, generatedSeatChange = null) {
  if (!canEditSeats || !editorOpen.value || !selectedScreening.value || savingSeats.value) return
  savingSeats.value = true
  seatError.value = ''
  const id = selectedScreening.value.id

  try {
    const result = await updateScreeningSeats(id, [...next])

    if (selectedScreening.value?.id === id) {
      serverOccupied.value = result.blockedSeats
      if (generatedSeatChange?.clearAll) {
        clearedGeneratedSeats.value = new Set(generatedOccupiedSeats.value)
      } else if (generatedSeatChange?.seats) {
        const clearedSeats = new Set(clearedGeneratedSeats.value)
        for (const seat of generatedSeatChange.seats) {
          if (generatedSeatChange.occupied) {
            clearedSeats.delete(seat)
          } else if (generatedOccupiedSeats.value.has(seat)) {
            clearedSeats.add(seat)
          }
        }
        clearedGeneratedSeats.value = clearedSeats
      } else if (generatedSeatChange?.reset) {
        clearedGeneratedSeats.value = new Set()
      }
      selectedSeats.value = selectedSeats.value.filter(seat => !next.has(`${seat.row}-${seat.seat}`))
    }
  } catch (error) {
    seatError.value = t('text.error-could-not-save-seats')
  } finally {
    savingSeats.value = false
  }
}

function editSeat(row, seat) {
  const next = new Set(occupiedSeats.value)
  const keys = [`${row}-${seat}`]
  if (getSeatType(row, seat) === 'double') keys.push(`${row}-${seat + 1}`)
  const occupied = !keys.some(key => next.has(key))

  for (const key of keys) {
    if (occupied) {
      next.add(key)
    } else {
      next.delete(key)
    }
  }

  saveBlockedSeats(next, { seats: keys, occupied })
}

function clearAllSeats() {
  saveBlockedSeats(new Set(), { clearAll: true })
}

function occupyAllSeats() {
  const seats = new Set()

  for (let seat = 1; seat <= vipSeats; seat++) {
    seats.add(`0-${seat}`)
  }
  for (let row = 1; row <= rows; row++) {
    for (let seat = 1; seat <= seatsPerRow; seat++) {
      seats.add(`${row}-${seat}`)
    }
  }

  saveBlockedSeats(seats, { reset: true })
}

const totalPrice = computed(() => selectedSeats.value.reduce((total, seat) => {
  const basePrice = Number(selectedScreening.value?.ticketPrice ?? 0)
  return total + (seat.type === 'double' ? basePrice * 2 : basePrice + (seat.type === 'vip' ? 5 : 0))
}, 0))
const movieIndex = computed(() => props.movies.findIndex(movie => movie.id === selectedMovie.value?.id))

function getImage(movie, index = 0) {
  const value = movie?.bannerUrl || movie?.posterUrl
  if (value?.startsWith('https://') || value?.startsWith('http://') || value?.startsWith('/uploads/')) {
    return getAssetUrl(value)
  }

  if (value?.endsWith('banner1.jpg')) return banner

  const match = value?.match(/poster([1-6])\.jpg$/)
  return match ? posters[Number(match[1]) - 1] : posters[Math.max(index, 0) % posters.length]
}

function selectMovie(movie) {
  selectedMovie.value = movie
  selectedCinema.value = ''
  selectedDate.value = ''
  selectedScreeningId.value = ''
  selectedSeats.value = []
  void fetchMovieScreenings(movie)
}

async function fetchMovieScreenings(movie = selectedMovie.value, background = false) {
  const request = ++latestScreeningsRequest
  if (!background) movieScreenings.value = []
  screeningError.value = ''

  if (!movie) {
    loadingScreenings.value = false
    return
  }

  loadingScreenings.value = !background
  try {
    const [data, latestMovie] = await Promise.all([
      getMovieScreenings(movie.id),
      getMovie(movie.id),
    ])

    if (request === latestScreeningsRequest && selectedMovie.value?.id === movie.id) {
      selectedMovie.value = latestMovie
      movieScreenings.value = data
    }
  } catch (error) {
    if (request === latestScreeningsRequest && selectedMovie.value?.id === movie.id) {
      if (!background) screeningError.value = t('text.error-could-not-load-screenings')
    }
  } finally {
    if (request === latestScreeningsRequest) {
      loadingScreenings.value = false
    }
  }
}

function selectScreening(screening) {
  selectedScreeningId.value = String(screening.id)
  selectedSeats.value = []
}

function isOccupied(row, seat) {
  const type = getSeatType(row, seat)
  return occupiedSeats.value.has(`${row}-${seat}`)
    || (type === 'double' && occupiedSeats.value.has(`${row}-${seat + 1}`))
}

function isSelected(row, seat) {
  return selectedSeats.value.some(selected => selected.row === row && selected.seat === seat)
}

function getSeatType(row, seat) {
  return selectedMovie.value?.seatTypes?.find(type => type.row === row && type.seat === seat)?.type ?? 'standard'
}

function getSeatLabel(row, seat, type = getSeatType(row, seat)) {
  if (type === 'vip') return `VIP-${seat}`
  if (type === 'double') return t('text.seat-double-label', { row, first: seat, second: seat + 1 })
  return `${row}-${seat}`
}

function getSeatCount(row) {
  return row === 0 ? vipSeats : seatsPerRow
}

function isDoubleSeatContinuation(row, seat) {
  return getSeatType(row, seat - 1) === 'double'
}

function toggleSeat(row, seat) {
  if (isOccupied(row, seat)) return
  const type = getSeatType(row, seat)
  selectedSeats.value = isSelected(row, seat)
    ? selectedSeats.value.filter(selected => selected.row !== row || selected.seat !== seat)
    : [...selectedSeats.value, { row, seat, type }]
}

function continueToCheckout() {
  if (!selectedMovie.value || !selectedScreening.value || selectedSeats.value.length === 0 || loadingSeats.value || seatError.value) return
  if (new Date(selectedScreening.value.startsAt).getTime() <=Date.now()) {
    alert(t('text.error-screening-already-started'))
    return
  }

  emit('checkout', {
    movie: selectedMovie.value,
    screening: selectedScreening.value,
    seats: selectedSeats.value,
    totalPrice: totalPrice.value
  })
}

watch(() => props.movie, movie => {
  if (movie) selectMovie(movie)
}, { immediate: true })

watch(() => props.movies, movies => {
  if (!selectedMovie.value) return

  if (movies.some(movie => movie.id === selectedMovie.value.id)) {
    void fetchMovieScreenings(selectedMovie.value, true)
  } else {
    selectMovie(null)
  }
})

watch(selectedCinema, () => {
  selectedDate.value = dates.value[0] ?? ''
  selectedScreeningId.value = ''
  selectedSeats.value = []
})

watch(selectedDate, () => {
  selectedScreeningId.value = ''
  selectedSeats.value = []
})

watch(() => selectedScreening.value?.id, () => {
  editorOpen.value = false
  selectedSeats.value = []
  clearedGeneratedSeats.value = new Set()
  fetchScreeningSeats()
}, { immediate: true })
</script>

<template>
  <section class="booking-section">
    <button class="booking-back" type="button" @click="emit('close')">{{ $t('text.back-to-movies') }}</button>
    <div v-if="!selectedMovie" class="movie-selection">
      <div class="booking-header">
        <span class="section-label">{{ $t('text.tickets') }}</span>
        <h1>{{ $t('text.choose-a-movie') }}</h1>
        <p>{{ $t('text.select-a-movie-to-see-cinemas-and-available-screenings') }}</p>
      </div>
      <div v-if="movies.length" class="booking-movie-search">
        <label class="sr-only" for="booking-movie-search">{{ $t('text.search-movies-by-title') }}</label>
        <div class="booking-movie-search-field">
          <i class="pi pi-search" aria-hidden="true"></i>
          <input
            id="booking-movie-search"
            v-model="movieSearchQuery"
            type="search"
            :placeholder="$t('text.search-movies-by-title-53656172')"
            autocomplete="off"
          />
          <button
            v-if="movieSearchQuery.trim()"
            type="button"
            :aria-label="$t('text.clear-movie-search')"
            @click="movieSearchQuery = ''"
          >
            <i class="pi pi-times" aria-hidden="true"></i>
          </button>
        </div>
      </div>
      <div v-if="matchingMovies.length" class="movie-selection-grid">
        <button v-for="movie in matchingMovies" :key="movie.id" class="movie-choice" type="button" @click="selectMovie(movie)">
          <img :src="getImage(movie, movies.indexOf(movie))" :alt="movie.title" />
          <span>{{ movie.title }}</span>
          <small>{{ movie.genre }} · {{ movie.duration }} {{ $t('text.min') }}</small>
        </button>
      </div>
      <p v-else-if="movies.length" class="booking-empty" role="status">
        {{ $t('text.no-movies-match') }}{{ movieSearchQuery.trim() }}”.
      </p>
      <p v-else class="booking-empty">{{ $t('text.no-movies-are-available-right-now') }}</p>
    </div>
    <template v-else>
      <header class="movie-banner" :style="{ backgroundImage: `linear-gradient(90deg, rgba(0,0,0,.72) 0%, rgba(0,0,0,.32) 55%, rgba(0,0,0,.15) 100%), url('${getImage(selectedMovie, movieIndex)}')` }">
        <div>
          <span class="section-label">{{ selectedMovie.genre }} · {{ selectedMovie.duration }} {{ $t('text.min-4d494e') }}</span>
          <h1>{{ selectedMovie.title }}</h1>
          <button class="change-movie" type="button" @click="selectMovie(null)">{{ $t('text.choose-another-movie') }}</button>
        </div>
      </header>
      <section class="booking-step">
        <div class="screening-header">
          <div class="step-heading screening-heading">
            <span>01</span>
            <div>
              <h2>{{ $t('text.choose-a-screening') }}</h2>
              <p>{{ $t('text.select-a-cinema-date-and-available-showtime') }}</p>
            </div>
          </div>
          <time class="screening-clock" :datetime="currentTime.toISOString()">
            <span>{{ formattedCurrentDate }}</span>
            <strong>{{ formattedCurrentTime }}</strong>
          </time>
        </div>
        <div class="booking-filters">
          <label class="filter-field">
            <span>{{ $t('text.cinema') }}</span>
            <select v-model="selectedCinema" :disabled="loadingScreenings || !cinemas.length">
              <option disabled value="">{{ $t('text.choose-cinema') }}</option>
              <option v-for="cinema in cinemas" :key="cinema.name" :value="cinema.name">{{ cinema.name }} · {{ cinema.city }}</option>
            </select>
          </label>
          <label class="filter-field">
            <span>{{ $t('text.date') }}</span>
            <select v-model="selectedDate" :disabled="!selectedCinema">
              <option disabled value="">{{ $t('text.choose-date') }}</option>
              <option v-for="date in dates" :key="date" :value="date">{{ new Date(`${date}T12:00:00`).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'long' }) }}</option>
            </select>
          </label>
        </div>
        <div v-if="selectedCinema && dateScreenings.length" class="showtime-list">
          <button v-for="screening in dateScreenings" :key="screening.id" type="button" class="showtime-button" :class="{ active: String(screening.id) === String(selectedScreeningId), 'prime-time': isPrimeTime(screening) }" @click="selectScreening(screening)">
            <div class="showtime-time-row">
              <strong>{{ new Date(screening.startsAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }}</strong>
              <span v-if="isPrimeTime(screening)" class="showtime-prime-time">
                {{ $t('text.prime-time') }}
              </span>
            </div>
            <span>{{ $t('text.hall') }} {{ screening.hallNumber }} · {{ screening.language }}</span>
            <b><span class="price-text">Price:</span> {{ Number(screening.ticketPrice).toFixed(2) }}€</b>
          </button>
        </div>
        <p v-if="loadingScreenings" class="booking-empty">{{ $t('text.loading-screenings') }}</p>
        <p v-else-if="screeningError" class="booking-empty">{{ screeningError }} <button type="button" @click="fetchMovieScreenings()">{{ $t('text.retry') }}</button></p>
        <p v-else-if="selectedCinema && !dateScreenings.length" class="booking-empty">{{ $t('text.no-screenings-are-available-for-this-date') }}</p>
        <p v-else-if="!cinemas.length" class="booking-empty">{{ $t('text.no-screenings-are-available-for-this-movie') }}</p>
      </section>
      <section v-if="selectedScreening" class="booking-step seat-step">
        <div class="step-heading">
          <span>02</span>
          <div><h2>{{ $t('text.choose-your-seats') }}</h2><p>{{ selectedScreening.building }} {{ $t('text.hall-c2b72048') }} {{ selectedScreening.hallNumber }} · {{ new Date(selectedScreening.startsAt).toLocaleString(locale, { dateStyle: 'medium', timeStyle: 'short' }) }}</p></div>
        </div>
        <div v-if="canEditSeats" class="seats-admin-bar">
          <button class="edit-movie-button" type="button" @click="editorOpen = !editorOpen">{{ editorOpen ? $t('text.exit-seat-editor') : $t('text.edit-occupied-seats') }}</button>
          <template v-if="editorOpen">
            <span>{{ $t('text.click-a-seat-to-change-occupancy') }}</span>
            <button class="edit-movie-button" type="button" :disabled="savingSeats || loadingSeats" @click="clearAllSeats">{{ $t('text.clear-all') }}</button>
            <button class="edit-movie-button" type="button" :disabled="savingSeats || loadingSeats" @click="occupyAllSeats">{{ $t('text.occupy-all') }}</button>
          </template>
        </div>
        <p v-if="seatError" class="seat-api-error">{{ seatError }}<button type="button" @click="fetchScreeningSeats">{{ $t('text.retry') }}</button></p>
        <p v-if="loadingSeats">{{ $t('text.loading-occupied-seats') }}</p>
        <div class="hall">
          <div class="screen"><span>{{ $t('text.screen') }}</span></div>
          <div class="seats">
              <div v-for="row in seatRows" :key="row" class="seat-row" :class="{ 'seat-row-vip': row === 0 }">
                <span v-if="row !== 0" class="row-number">{{ row }}</span>
                <template v-for="seat in getSeatCount(row)" :key="`${row}-${seat}`">
                  <button
                    v-if="!isDoubleSeatContinuation(row, seat)"
                    class="seat"
                    :class="{
                      selected: !editorOpen && isSelected(row, seat),
                      occupied: isOccupied(row, seat),
                      editing: editorOpen,
                      vip: getSeatType(row, seat) === 'vip',
                      double: getSeatType(row, seat) === 'double',
                    }"
                    :disabled="loadingSeats || savingSeats || !!seatError || (!editorOpen && isOccupied(row, seat))"
                    :aria-label="`${getSeatLabel(row, seat)}${isOccupied(row, seat) ? ', occupied' : ''}`"
                    type="button"
                    @click="editorOpen ? editSeat(row, seat) : toggleSeat(row, seat)"
                  >
                    {{ getSeatType(row, seat) === 'double' ? $t('text.value1-value2', { value1: seat, value2: seat + 1 }) : getSeatType(row, seat) === 'vip' ? $t('text.vip') : seat }}
                  </button>
                </template>
                <span v-if="row !== 0" class="row-number">{{ row }}</span>
              </div>
          </div>
          <div class="legend">
            <div><span class="legend-seat free"></span>{{ $t('text.available') }}</div>
            <div><span class="legend-seat vip"></span>{{ $t('text.vip-5') }}</div>
            <div><span class="legend-seat double"></span>{{ $t('text.double-2-tickets') }}</div>
            <div><span class="legend-seat selected"></span>{{ $t('text.selected') }}</div>
            <div><span class="legend-seat occupied"></span>{{ $t('text.occupied') }}</div>
          </div>
        </div>
      </section>
      <footer v-if="selectedScreening && !editorOpen" class="booking-summary">
        <div class="selected-info"><span>{{ $t('text.selected-seats') }}</span><strong>{{ selectedSeats.length ? selectedSeats.map(seat => getSeatLabel(seat.row, seat.seat, seat.type)).join(', ') : $t('text.choose-at-least-one-seat') }}</strong></div>
        <div class="price"><span>{{ $t('text.total-546f7461') }}</span><strong>€{{ totalPrice.toFixed(2) }}</strong></div>
        <button class="continue-button" :disabled="selectedSeats.length === 0 || loadingSeats || !!seatError" type="button" @click="continueToCheckout">{{ $t('text.continue-to-checkout') }} <span aria-hidden="true">→</span></button>
      </footer>
    </template>
  </section>
</template>