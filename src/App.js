import axios from 'axios';
import { Url } from './url/url';
import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { useEffect } from 'react';
import {useDispatch} from 'react-redux'
// routes
import Router from './routes';
// theme
import ThemeProvider from './theme';
// components
import { StyledChart } from './components/chart';
import ScrollToTop from './components/scroll-to-top';
import "./App.css"
import {categorydata} from './redux/slice/category'
import {subcategorydata} from './redux/slice/subcategory'
import {productdata} from './redux/slice/product'
import {userdata} from './redux/slice/user'
import { blogdata } from './redux/slice/blog';
import { characterdata } from './redux/slice/character';
import { subcharacterdata } from './redux/slice/subcharacter';
import { bannerdata } from './redux/slice/banner';
import { orderdata } from './redux/slice/order';

// ----------------------------------------------------------------------

// Never forward staff credentials to upload destinations or other origins.
const apiOrigin = new URL(Url).origin;
axios.interceptors.request.use(config => {
  const token = localStorage.getItem('token');
  const target = new URL(axios.getUri(config), window.location.origin);
  if (token && target.origin === apiOrigin && !target.pathname.startsWith('/admin/login')) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
axios.interceptors.response.use(response => response, error => {
  const sent = error.config?.headers?.Authorization;
  const token = localStorage.getItem('token');
  if (token && sent === `Bearer ${token}` && [401, 403].includes(error.response?.status) &&
      new URL(axios.getUri(error.config), window.location.origin).origin === apiOrigin) {
    localStorage.removeItem('token');
    localStorage.removeItem('admin');
    window.location.replace('/login');
  }
  return Promise.reject(error);
});

export default function App() {
  const dispatch = useDispatch()
  useEffect(()=>{
    dispatch(categorydata()) 
    dispatch(subcategorydata()) 
    dispatch(characterdata()) 
    dispatch(subcharacterdata()) 
    dispatch(productdata()) 
    if (localStorage.getItem("token")) dispatch(userdata()) 
    dispatch(blogdata()) 
    dispatch(bannerdata()) 
    if (localStorage.getItem("token")) dispatch(orderdata()) 
  }, []) 
  return (
    <>
     <HelmetProvider>
       <BrowserRouter>
         <ThemeProvider>
          <ScrollToTop />
          <StyledChart />
          <Router />
         </ThemeProvider>
       </BrowserRouter>
     </HelmetProvider>
    </>
  );
}

