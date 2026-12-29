/** Production environment. Swapped in for `environment.ts` by `angular.json`'s `fileReplacements`. */
export const environment = {
  /** Off: on a free Gemini key Google can read the texts, and profiles hold personal data. */
  autoTranslate: false,
  production: true,
  apiBaseUrl: 'https://maplibera-backend-853674363885.us-central1.run.app',
  firebase: {
    apiKey: 'AIzaSyCkIZvS2m7UGc2FhQZj-v4xIj7MyTsUlOI',
    authDomain: 'maplibera.firebaseapp.com',
    projectId: 'maplibera',
    appId: '1:853674363885:web:8fac2cac64cea15eef35e4',
  },
};
