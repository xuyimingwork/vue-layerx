import { createApp } from 'vue'
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import App from './app/App.vue'
import { router } from './router/index'
import './style.css'

createApp(App).use(ElementPlus).use(router).mount('#app')
