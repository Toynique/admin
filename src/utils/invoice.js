import axios from 'axios';
import { Url } from '../url/url';

// Opens a server PDF in a new tab, ready to print.
async function openPdf(path, filename) {
  const tab = window.open('', '_blank')
  try {
    const { data } = await axios.get(`${Url}${path}`, { responseType: 'blob', timeout: 60000 })
    const url = window.URL.createObjectURL(data)
    if (tab) tab.location = url
    else Object.assign(document.createElement('a'), { href: url, download: filename }).click()
    return true
  } catch (error) {
    tab?.close()
    const reply = error.response?.data
    const message = reply instanceof Blob ? await reply.text().then(JSON.parse).then(body => body.message).catch(() => '') : ''
    window.alert(message || 'Unable to open the document. Please try again.')
    return false
  }
}

export const openInvoice = id => openPdf(`/api/invoice/${id}`, `invoice-${id}.pdf`)
export const openCreditNote = (id, index) => openPdf(`/api/invoice/${id}/credit-note/${index}`, `credit-note-${id}-${index + 1}.pdf`)
