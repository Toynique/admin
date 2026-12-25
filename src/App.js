import { BrowserRouter } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { useEffect } from 'react';
import axios from 'axios';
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
import { blogdata } from './redux/slice/blog';
import { characterdata } from './redux/slice/character';
import { subcharacterdata } from './redux/slice/subcharacter';
import { bannerdata } from './redux/slice/banner';
import { Url } from './url/url';

// Request authentication is installed once in src/index.js.
// Expired/invalid admin sessions should not leave the dashboard appearing logged in.
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = new URL(error?.config?.url || '', error?.config?.baseURL || Url);
    const apiOrigin = new URL(Url).origin;
    const isPublicAdminAuthRoute = ['/admin/login', '/admin/forget-password', '/admin/resetPassword'].includes(requestUrl.pathname);
    if (error?.response?.status === 401 && requestUrl.origin === apiOrigin && !isPublicAdminAuthRoute) {
      localStorage.removeItem('token');
      localStorage.removeItem('admin');
      if (window.location.pathname !== '/login') {
        window.location.assign('/login');
      }
    }
    return Promise.reject(error);
  }
);

// ----------------------------------------------------------------------

export default function App() {
  const dispatch = useDispatch()
  useEffect(()=>{
    dispatch(categorydata())
    dispatch(subcategorydata())
    dispatch(characterdata())
    dispatch(subcharacterdata())
    dispatch(productdata())
    dispatch(blogdata())
    dispatch(bannerdata())
  }, [dispatch])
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
