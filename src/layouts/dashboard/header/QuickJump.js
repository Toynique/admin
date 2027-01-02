import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Autocomplete, TextField } from '@mui/material';
import navConfig from '../nav/config';
import { matchQuestion } from '../../../utils/ask';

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
  const asked = matchQuestion(text);
  const found = pages.filter((item) => item.label.toLowerCase().includes(text.trim().toLowerCase()));
  let options = asked ? [...found, { label: `Ask: ${asked.ask}`, path: `/dashboard/insights?q=${asked.id}` }] : found;
  if (/^\d{4,}$/.test(number)) options = [{ label: `Open order #${number}`, path: `/dashboard/order/${number}` }];
  return (
    <Autocomplete
      sx={{ width: { xs: 240, sm: 360 } }} size="small" autoHighlight value={null} inputValue={text} options={options}
      filterOptions={(list) => list}
      onInputChange={(_event, value, reason) => setText(reason === 'input' ? value : '')}
      onChange={(_event, item) => { if (item) { setText(''); input.current?.blur(); navigate(item.path); } }}
      renderInput={(params) => <TextField {...params} inputRef={input} placeholder="Search or ask: best seller?" />}
    />
  );
}
