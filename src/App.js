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

// Expired/invalid admin sessions should not leave the dashboard appearing logged in.
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    let isApiRequest = false;
    try {
      const requestUrl = new URL(error?.config?.url || '', error?.config?.baseURL || window.location.origin);
      const apiOrigin = new URL(Url).origin;
      isApiRequest = requestUrl.origin === apiOrigin;
    } catch (parseError) {
      // Ignore malformed request URLs; preserve the original request error.
    }
    if (error?.response?.status === 401 && isApiRequest && !String(error?.config?.url || '').includes('/admin/login')) {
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
