import { createI18n } from 'vue-i18n';
import en from '../locales/en.json';
import et from '../locales/et.json';
import lv from '../locales/lv.json';
import pl from '../locales/pl.json';
import ru from '../locales/ru.json';

const locales = ['en', 'et', 'ru', 'pl', 'lv'];
// The three forms are ordered as one / few / many in Polish and Russian,
// and one / other / zero in Latvian.
function pluralRule(locale, middleForm) {
  const rules = new Intl.PluralRules(locale);
  return (count) => {
    const form = rules.select(count);
    if (form === 'one') return 0;
    return form === middleForm ? 1 : 2;
  };
}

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
  pluralRules: {
    pl: pluralRule('pl', 'few'),
    ru: pluralRule('ru', 'few'),
    lv: pluralRule('lv', 'other'),
  },
  messages: { en, et, ru, pl, lv },
});
