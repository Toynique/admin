import React, { useEffect } from 'react';
import { useDispatch  } from 'react-redux';
import Swal from 'sweetalert2'
import axios from 'axios'
import { Link } from 'react-router-dom';
import { Url } from '../../../url/url';
import { productdata } from '../../../redux/slice/product'
import '../../../components/page/pages.css'


export default function ProductDataList(props) {
    const dispatch = useDispatch() 
    const data = props.data 
    const productDrop = async(id)=>{
        Swal.fire({
            title: 'Are you sure?',
            text: "You won't be able to revert this!",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#3085d6',
            cancelButtonColor: '#d33',
            confirmButtonText: 'Yes, delete it!'
          }).then(async(result) => {
            if (result.isConfirmed) { 
                await axios.delete(`${Url}/product/delete/${id}` ).then(()=>{ 
                        Swal.fire({
                        position: 'top-end',
                        icon: 'success',
                        title: 'Item Delete Successfully',
                        showConfirmButton: false,
                        timer: 1000
                        })
                        dispatch(productdata())
                 }).catch((error)=>{
                        Swal.fire({
                            position: 'top-end',
                            icon: 'error',
                            title: 'something went wrong',
                            showConfirmButton: false,
                            timer: 1500
                        })
                    })
                 
            }
        }) 
    } 
  const money = value => (Number.isFinite(Number(value)) && value !== '' && value !== null ? `₹${Number(value).toLocaleString('en-IN')}` : '—')
  const stock = toy => {
    if (!Number.isSafeInteger(toy.remainingProduct)) return <span className="tq-pill warn">Check stock</span>
    if (toy.remainingProduct <= 0) return <span className="tq-pill bad">Sold out</span>
    return <span className={`tq-pill ${toy.remainingProduct <= 5 ? 'warn' : 'good'}`}>{toy.remainingProduct} left</span>
  }
  return (
    <div className="tq-table-wrap">
      <table className="tq-table">
        <thead><tr><th>Toy</th><th>Category</th><th>Character</th><th className="tq-num">Price</th><th>Stock</th><th>Actions</th></tr></thead>
        <tbody>
          {data.map((toy) => (
            <tr key={toy._id}>
              <td className="tq-lead"><div className="tq-name"><img className="tq-thumb" src={toy.thumbnailImage} alt="" /><div><b>{toy.productName}</b><span className="tq-sub">{toy.sku || 'No SKU'}</span></div></div></td>
              <td data-label="Category"><div>{toy.category}<span className="tq-sub">{toy.subcategory}</span></div></td>
              <td data-label="Character"><div>{toy.character}<span className="tq-sub">{toy.subcharacter}</span></div></td>
              <td data-label="Price" className="tq-num"><div>{money(toy.salePrice)}{Number(toy.mrp) > Number(toy.salePrice) && <span className="tq-sub"><s>{money(toy.mrp)}</s></span>}</div></td>
              <td data-label="Stock">{stock(toy)}</td>
              <td data-label="Actions">
                <div className="tq-actions">
                  <Link className="tq-btn" to={`/dashboard/product/${toy._id}`}>View</Link>
                  <Link className="tq-btn" to={`/dashboard/updateproduct/${toy._id}`}>Edit</Link>
                  <button type="button" className="tq-btn danger" onClick={() => productDrop(toy._id)}>Delete</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
