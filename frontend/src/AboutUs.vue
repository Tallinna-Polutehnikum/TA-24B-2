<script setup>
  import { onMounted, ref } from 'vue';
  import { useI18n } from 'vue-i18n';
  import './AboutUs.css';
  import { getCinemas } from './services/api';
  import interplexImage from './assets/cinemas/interplex.jpg';
  import shafferImage from './assets/cinemas/shaffer.jpg';
  import inCinematicoImage from './assets/cinemas/incinematico.jpg';
  import cinemaCubedImage from './assets/cinemas/cinemacubed.jpg';
  import apollyonImage from './assets/cinemas/apollyon.jpg';
  import howtocinemaImage from './assets/cinemas/howtocinema.jpg';
  import kartuzovAvatar from './assets/other/AK avatar.jpg.jpg';
  import cibisAvatar from './assets/other/SC avatar.jpg.png';
  import helmrosinAvatar from './assets/other/DH avatar.jpg.jpg';

  const cinemas = ref([]);
  const cinemasLoading = ref(true);
  const cinemasError = ref('');
  const { t } = useI18n({ useScope: 'global' });
  const developers = [
    { name: 'Daniel Helmrosin', avatar: helmrosinAvatar },
    { name: 'Aleksander Kartuzov', avatar: kartuzovAvatar },
    { name: 'Samir Cibis', avatar: cibisAvatar },
  ];
  const cinemaImages = {
    'InterPlex Cinema': interplexImage,
    'Shaffer Cinema': shafferImage,
    'In Cinematico': inCinematicoImage,
    'Apollyon Cinema': apollyonImage,
    CinemaCubed: cinemaCubedImage,
    HowToCinema: howtocinemaImage,
  };
  const fallbackCinemaImages = Object.values(cinemaImages);
  const cinemaCoordinates = {
    'InterPlex Cinema': { latitude: 59.438283, longitude: 24.756450 },
    'Shaffer Cinema': { latitude: 59.435304, longitude: 24.745229 },
    'In Cinematico': { latitude: 59.408511, longitude: 24.689503 },
    'Apollyon Cinema': { latitude: 59.421856, longitude: 24.795709 },
    'CinemaCubed': { latitude: 59.433593, longitude: 24.751325 },
    'HowToCinema': { latitude: 59.433126, longitude: 24.752033 },
  };

  async function loadCinemas() {
    cinemasLoading.value = true;
    cinemasError.value = '';

    try {
      cinemas.value = await getCinemas();
    } catch (error) {
      cinemasError.value = error instanceof Error ? error.message : t('text.error-could-not-load-cinemas');
    } finally {
      cinemasLoading.value = false;
    }
  }

  function getMapUrl(coordinates) {
    return `https://www.openstreetmap.org/?mlat=${coordinates.latitude}&mlon=${coordinates.longitude}#map=18/${coordinates.latitude}/${coordinates.longitude}`;
  }

  function getCinemaImage(cinema, index) {
    return cinemaImages[cinema.name] ?? fallbackCinemaImages[index % fallbackCinemaImages.length];
  }

  onMounted(loadCinemas);
</script>

<template>
  <div class="about-page">
    <h1 class="about-us">{{ $t('text.about-us') }}</h1>
    <p>{{ $t('text.bradar-cinema-is-a-cinema-website-created-as-a-school-project-by') }}</p>
    <p>{{ $t('text.our-team-is-trying-to-be-the-best-in-our-job-and-make-searches-f') }}</p>
    <p>{{ $t('text.this-site-was-created-by-team-of-3-people-down-below') }}</p>
    <section class="developers-section" aria-labelledby="developers-heading">
      <h2 id="developers-heading">{{ $t('text.our-developers') }}</h2>
      <div class="developer-grid">
        <article v-for="developer in developers" :key="developer.name" class="developer-card">
          <div class="developer-card-header">
            <i class="pi pi-user" aria-hidden="true"></i>
            <img class="developer-avatar" :src="developer.avatar" :alt="`${developer.name} avatar`" />
          </div>
          <strong>{{ developer.name }}</strong>
          <span>{{ $t('text.developer-techno-tln-kesklinn') }}</span>
        </article>
      </div>
    </section>
    <section class="cinemas-section" aria-labelledby="cinemas-heading">
      <h2 id="cinemas-heading">{{ $t('text.our-cinemas') }}</h2>
      <p v-if="cinemasLoading" class="cinemas-status" role="status">{{ $t('text.loading-cinemas') }}</p>
      <div v-else-if="cinemasError" class="cinemas-status" role="alert">
        <p>{{ cinemasError }}</p>
        <button class="cinemas-retry" type="button" @click="loadCinemas">{{ $t('text.try-again') }}</button>
      </div>
      <p v-else-if="cinemas.length === 0" class="cinemas-status">{{ $t('text.no-cinemas-are-available-yet') }}</p>
      <div v-else class="cinema-list">
        <article v-for="(cinema, index) in cinemas" :key="cinema.name" class="cinema-card">
          <img class="cinema-image" :src="getCinemaImage(cinema, index)" :alt="`${cinema.name} cinema`" />
          <div class="cinema-details">
            <h3>{{ cinema.name }}</h3>
            <ul>
              <li>{{ $t('text.city') }} {{ cinema.city }}</li>
              <li>{{ $t('text.address') }} {{ cinema.address }}</li>
              <li>{{ $t('text.halls') }} {{ cinema.hallCount }} {{ $t('text.screening-halls', Number(cinema.hallCount)) }}</li>
              <li>{{ $t('text.working-time-10-00-22-30') }}</li>
              <li v-if="cinemaCoordinates[cinema.name]">
                <a class="cinema-map-link" :href="getMapUrl(cinemaCoordinates[cinema.name])" target="_blank" rel="noopener noreferrer">{{ $t('text.view-location-on-openstreetmap') }}</a>
              </li>
            </ul>
          </div>
        </article>
      </div>
      <p class="cinemas-attribution">{{ $t('text.coordinates') }} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">{{ $t('text.openstreetmap-contributors') }}</a></p>
    </section>
  </div>
</template>
