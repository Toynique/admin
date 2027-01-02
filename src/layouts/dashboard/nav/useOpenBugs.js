import { useEffect, useState } from 'react';
import axios from 'axios';
import { Url } from '../../../url/url';

// How many bugs are waiting, for the red count in the menu. Stays quiet if it cannot be read.
export default function useOpenBugs(pathname) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    axios.get(`${Url}/api/health/count`, { signal: controller.signal, timeout: 10000 })
      .then(({ data }) => setCount(Number(data?.open) || 0))
      .catch(() => {});
    return () => controller.abort();
  }, [pathname]);
  return count;
}
