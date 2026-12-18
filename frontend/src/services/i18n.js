import { createI18n } from 'vue-i18n';
import en from '../locales/en.json';
import et from '../locales/et.json';
import lv from '../locales/lv.json';
import pl from '../locales/pl.json';
import ru from '../locales/ru.json';

const locales = ['en', 'et', 'ru', 'pl', 'lv'];
const savedLocale = localStorage.getItem('bradar-locale');
const browserLocale = navigator.language.split('-')[0];
const initialLocale = locales.includes(savedLocale)
  ? savedLocale
  : locales.includes(browserLocale)
    ? browserLocale
    : 'en';

export default createI18n({
  legacy: false,
  locale: initialLocale,
  fallbackLocale: 'en',
  messages: { en, et, ru, pl, lv },
});
