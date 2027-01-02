import axios from 'axios';
import { Url } from '../../url/url';
import { suggestions } from '../../utils/suggestions';

export default async function loadSuggestions() {
  const options = { timeout: 30000 };
  const results = await Promise.allSettled([
    axios.get(`${Url}/api/order`, options), axios.get(`${Url}/product`, options),
    axios.get(`${Url}/api/rating/all`, options), axios.get(`${Url}/api/health`, options),
  ]);
  const [orders, products, reviews, health] = results.map((result) => result.value?.data);
  const lists = { orders, products, reviews, reports: health?.reports };
  const named = { orders: 'orders', products: 'toys', reviews: 'reviews', reports: 'website bugs' };
  const missing = Object.keys(named).filter((key) => !Array.isArray(lists[key])).map((key) => named[key]);
  const usable = Object.fromEntries(Object.entries(lists).map(([key, value]) => [key, Array.isArray(value) ? value : []]));
  return { items: suggestions(usable), missing };
}
