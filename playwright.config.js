import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'tests/browser',timeout:180000,expect:{timeout:12000},fullyParallel:true,
  workers:process.env.CI?2:3,retries:0,reporter:[['list'],['json',{outputFile:'test-results/results.json'}],['html',{open:'never'}]],
  use:{baseURL:'http://127.0.0.1:4173',viewport:{width:1440,height:900},trace:'retain-on-failure',screenshot:'only-on-failure'},
  webServer:{command:'node scripts/serve.mjs',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI,timeout:15000}
});
