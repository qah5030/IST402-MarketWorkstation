import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./tests',timeout:60000,use:{launchOptions:{args:['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']},baseURL:'http://127.0.0.1:5174',viewport:{width:1440,height:1000}},reporter:'list'});
