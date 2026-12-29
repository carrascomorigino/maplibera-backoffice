/**
 * Local data. Swapped in for `environment.ts` by the `local` configuration in `angular.json`
 * (`npm run start:local`, port 4201): `/backend` goes to the backend on this PC (localhost:8081), so
 * a test here cannot change live data.
 */
export const environment = {
  /** Off: on a free Gemini key Google can read the texts, and profiles hold personal data. */
  autoTranslate: false,
  production: false,
  apiBaseUrl: '/backend',
  firebase: {
    apiKey: 'AIzaSyCkIZvS2m7UGc2FhQZj-v4xIj7MyTsUlOI',
    authDomain: 'maplibera.firebaseapp.com',
    projectId: 'maplibera',
    appId: '1:853674363885:web:8fac2cac64cea15eef35e4',
  },
};
