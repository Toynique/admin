import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useDispatch , useSelector } from 'react-redux';
import Swal from 'sweetalert2'
import axios from 'axios'
// @mui
import { Button, Container } from '@mui/material';
// components
import PageHead from '../components/page/PageHead';
// mock
 
import { Url } from '../url/url';
import { blogdata } from '../redux/slice/blog';
import { bannerdata } from '../redux/slice/banner';


// ----------------------------------------------------------------------



// ----------------------------------------------------------------------

export default function BannerPage() {
  const bannerAllData = useSelector(store => store.banner.data)
  const dispatch = useDispatch() 

  const blogdrop = async(id)=>{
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
            await axios.delete(`${Url}/api/banner/${id}` ).then(()=>{ 
                    Swal.fire({
                    position: 'top-end',
                    icon: 'success',
                    title: 'Item Delete Successfully',
                    showConfirmButton: false,
                    timer: 1000
                    })
                    dispatch(bannerdata())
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
  return (
    <>
      <Helmet><title>Banners | Toynique Admin</title></Helmet>
      <Container maxWidth="xl">
        <PageHead title="Banners" note="The pictures at the top of the website, one for each screen size.">
          <Button variant="contained" component={Link} to="/dashboard/add-banner">Add banner</Button>
        </PageHead>
        <div className="tq-table-wrap">
          <table className="tq-table">
            <thead><tr><th>Title</th><th>Large screen</th><th>Tablet</th><th>Mobile</th><th>Action</th></tr></thead>
            <tbody>
              {bannerAllData.map((banner) => (
                <tr key={banner._id}>
                  <td className="tq-lead"><b>{banner.title}</b></td>
                  <td data-label="Large screen"><img className="tq-banner" src={banner.bannerLg} alt="" /></td>
                  <td data-label="Tablet"><img className="tq-banner" src={banner.bannerMd} alt="" /></td>
                  <td data-label="Mobile"><img className="tq-banner" src={banner.bannerSm} alt="" /></td>
                  <td data-label="Action"><button type="button" className="tq-btn danger" onClick={() => blogdrop(banner._id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {bannerAllData.length === 0 && <div className="tq-empty">No banners yet.</div>}
        </div>
      </Container>
    </>
  );
}
