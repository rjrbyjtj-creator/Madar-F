import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.replik.mobile',
  appName: 'REPLIK',
  webDir: 'mobile',
  server: {
    url: 'https://rjrbyjtj-creator.github.io/Madar-F/mobile/',
    cleartext: false,
    androidScheme: 'https'
  },
  android: {
    allowMixedContent: false
  }
};

export default config;
