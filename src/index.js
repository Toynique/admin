import ReactDOM from 'react-dom/client';
import {Provider} from 'react-redux'
import axios from 'axios';

import App from './App';
import {store} from './redux/Store'
import {Url} from './url/url';
import * as serviceWorker from './serviceWorker';
import reportWebVitals from './reportWebVitals';

// Attach the admin token only to requests sent to Toynique's own API.
// Never forward it to S3, payment gateways, or other external hosts.
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    try {
      const requestUrl = new URL(config.url || '', config.baseURL || Url);
      const apiOrigin = new URL(Url).origin;
      if (requestUrl.origin === apiOrigin) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      // Leave malformed or non-URL requests unchanged.
    }
  }
  return config;
});

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <Provider store={store}>
    <App />
  </Provider>
);

serviceWorker.unregister();
reportWebVitals();
