import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Autocomplete, TextField } from '@mui/material';
import navConfig from '../nav/config';

const pages = navConfig.flatMap((group) => group.items.map((item) => ({ label: item.title, path: item.path })));

// Type a page name or an order number. Ctrl+K (or Cmd+K) jumps here.
export default function QuickJump() {
  const navigate = useNavigate();
  const input = useRef(null);
  const [text, setText] = useState('');
  useEffect(() => {
    const onKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); input.current?.focus(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const number = text.replace('#', '').trim();
  const options = /^\d{4,}$/.test(number) ? [{ label: `Open order #${number}`, path: `/dashboard/order/${number}` }] : pages;
  return (
    <Autocomplete
      sx={{ width: { xs: 200, sm: 340 } }} size="small" autoHighlight value={null} inputValue={text} options={options}
      filterOptions={(list) => (/^#?\d{4,}$/.test(text.trim()) ? list : list.filter((item) => item.label.toLowerCase().includes(text.trim().toLowerCase())))}
      onInputChange={(_event, value, reason) => setText(reason === 'input' ? value : '')}
      onChange={(_event, item) => { if (item) { setText(''); input.current?.blur(); navigate(item.path); } }}
      renderInput={(params) => <TextField {...params} inputRef={input} placeholder="Find a page or order number" />}
    />
  );
}
