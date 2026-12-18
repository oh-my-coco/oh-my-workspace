import { createApp } from 'vue'
import { createI18n } from 'vue-i18n'
import { zh } from './zh'
import App from './App.vue'
import './app.css'
const i18n = createI18n({
  legacy: false,
  locale: 'zh-CN',
  fallbackLocale: false,
  messages: { 'zh-CN': zh },
})
createApp(App).use(i18n).mount('#app')
