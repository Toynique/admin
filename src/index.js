import ReactDOM from 'react-dom/client';
import axios from 'axios';
import { Provider } from 'react-redux';
import { Url } from './url/url';

//
import App from './App';
import { store } from './redux/Store';
import * as serviceWorker from './serviceWorker';
import reportWebVitals from './reportWebVitals';

// Attach the logged-in admin JWT to every API request. The login endpoint remains
// public because no token is added until one exists in localStorage.
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  const apiOrigin = new URL(Url).origin;
  const requestOrigin = new URL(config.url || '', config.baseURL || window.location.origin).origin;

  // Never send the Admin JWT to third-party services such as S3 pre-signed URLs.
  if (token && requestOrigin === apiOrigin) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ----------------------------------------------------------------------

const root = ReactDOM.createRoot(document.getElementById('root'));

root.render(
  <Provider store={store}>
    <App />
  </Provider>
);

// If you want to enable client cache, register instead.
serviceWorker.unregister();

// If you want to start measuring performance in your app, pass a function
// to log results (for example, reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
