import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import axios from 'axios';
// routes
import Router from './routes';
// theme
import ThemeProvider from './theme';
// components
import { StyledChart } from './components/chart';
import ScrollToTop from './components/scroll-to-top';
import "./App.css";
import { Url } from './url/url';
import { categorydata } from './redux/slice/category';
import { subcategorydata } from './redux/slice/subcategory';
import { productdata } from './redux/slice/product';
import { userdata } from './redux/slice/user';
import { blogdata } from './redux/slice/blog';
import { characterdata } from './redux/slice/character';
import { subcharacterdata } from './redux/slice/subcharacter';
import { bannerdata } from './redux/slice/banner';
import { orderdata } from './redux/slice/order';

// Attach the admin JWT only to requests sent to the Toynique API, never to S3 or third-party URLs.
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  const requestUrl = new URL(config.url || '', window.location.origin);
  const apiOrigin = new URL(Url).origin;

  if (token && requestUrl.origin === apiOrigin) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl = new URL(error?.config?.url || '', window.location.origin);
    const apiOrigin = new URL(Url).origin;

    if ((status === 401 || status === 403) &&
        requestUrl.origin === apiOrigin &&
        localStorage.getItem('token')) {
      localStorage.removeItem('token');
      localStorage.removeItem('admin');
      window.location.assign('/login');
    }

    return Promise.reject(error);
  }
);

// ----------------------------------------------------------------------

export default function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(categorydata());
    dispatch(subcategorydata());
    dispatch(characterdata());
    dispatch(subcharacterdata());
    dispatch(productdata());
    dispatch(blogdata());
    dispatch(bannerdata());

    // Orders and customer records are admin-only. Do not call these endpoints
    // from the public login screen or before an admin session exists.
    if (localStorage.getItem('token')) {
      dispatch(orderdata());
      dispatch(userdata());
    }
  }, [dispatch]);

  return (
    <HelmetProvider>
      <BrowserRouter>
        <ThemeProvider>
          <ScrollToTop />
          <StyledChart />
          <Router />
        </ThemeProvider>
      </BrowserRouter>
    </HelmetProvider>
  );
}
