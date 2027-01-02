import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { Alert, Button, Container } from '@mui/material';
import { Url } from '../url/url';
import PageHead from '../components/page/PageHead';
import { gstCsv } from '../utils/gstCsv';

const rupees = paise => `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`;
// This month on Indian time, as the month picker writes it.
const thisMonth = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7);

export default function Gst() {
  const [month, setMonth] = useState(thisMonth);
  const [report, setReport] = useState(null);
  const [failed, setFailed] = useState(false);
  const load = useCallback(() => {
    setReport(null);
    setFailed(false);
    if (!month) return undefined;
    const controller = new AbortController();
    axios.get(`${Url}/api/invoice/report`, { params: { month }, signal: controller.signal, timeout: 60000 })
      .then(({ data }) => { if (!Array.isArray(data?.rows)) throw new Error('Invalid report'); setReport(data); })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [month]);
  useEffect(() => load(), [load]);

  const download = () => {
    const url = window.URL.createObjectURL(new Blob([`\ufeff${gstCsv(report)}`], { type: 'text/csv;charset=utf-8' }));
    Object.assign(document.createElement('a'), { href: url, download: `toynique-gst-${month}.csv` }).click();
    window.URL.revokeObjectURL(url);
  };
  const gst = row => row.cgst + row.sgst + row.igst;

  return (
    <>
      <Helmet><title>GST report | Toynique Admin</title></Helmet>
      <Container maxWidth="xl">
        <PageHead title="GST report" note="Invoices and credit notes made in the month, for your CA.">
          <Button variant="contained" disabled={!report?.rows.length} onClick={download}>Download for CA</Button>
        </PageHead>
        <div className="tq-panel"><div className="tq-tools">
          <label htmlFor="tq-month">Month<input id="tq-month" type="month" className="tq-input" value={month} onChange={event => setMonth(event.target.value)} /></label>
        </div></div>
        {failed && <Alert severity="error" action={<Button onClick={load}>Try again</Button>}>The report could not be loaded.</Alert>}
        {!failed && !report && month && <p>Preparing the report…</p>}
        {report?.problems.map(problem => <Alert key={problem.orderId} severity="warning" sx={{ mb: 1 }}>Order #{problem.orderId} is left out: {problem.message}</Alert>)}
        {report && (
          <>
            <div className="tq-panel"><div className="tq-tools">
              <div className="tq-grow"><span className="tq-sub">Net sales (with GST)</span><b>{rupees(report.totals.total)}</b></div>
              <div className="tq-grow"><span className="tq-sub">Taxable value</span><b>{rupees(report.totals.taxable)}</b></div>
              <div className="tq-grow"><span className="tq-sub">Net GST</span><b>{rupees(gst(report.totals))}</b></div>
            </div></div>
            <div className="tq-table-wrap">
              {report.rows.length === 0 ? <div className="tq-empty">No invoices or credit notes in this month.</div> : (
                <table className="tq-table">
                  <thead><tr><th>Document</th><th>Date</th><th>Order</th><th className="tq-num">Taxable</th><th className="tq-num">GST</th><th className="tq-num">Total</th></tr></thead>
                  <tbody>
                    {report.rows.map(row => (
                      <tr key={row.number}>
                        <td data-label="Document"><div><b>{row.number}</b><span className="tq-sub">{row.type}{row.reason && `: ${row.reason}`}</span></div></td>
                        <td data-label="Date">{row.date}</td>
                        <td data-label="Order"><Link to={`/dashboard/order/${row.orderId}`}>#{row.orderId}</Link></td>
                        <td data-label="Taxable" className="tq-num">{rupees(row.taxable)}</td>
                        <td data-label="GST" className="tq-num">{rupees(gst(row))}</td>
                        <td data-label="Total" className="tq-num">{rupees(row.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </Container>
    </>
  );
}
