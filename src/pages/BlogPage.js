import { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useDispatch , useSelector } from 'react-redux';
import Swal from 'sweetalert2'
import axios from 'axios'
// @mui
import { Button, Container } from '@mui/material';
// components
// mock

import { Url } from '../url/url';
import { blogdata } from '../redux/slice/blog';
import { fDate } from '../utils/formatTime';
import PageHead from '../components/page/PageHead';


// ----------------------------------------------------------------------

export default function BlogPage() {
  const blogAllData = useSelector(store => store.blog.data)
  const dispatch = useDispatch() 
  const [query, setQuery] = useState('')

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
            await axios.delete(`${Url}/blog/${id}` ).then(()=>{ 
                    Swal.fire({
                    position: 'top-end',
                    icon: 'success',
                    title: 'Item Delete Successfully',
                    showConfirmButton: false,
                    timer: 1000
                    })
                    dispatch(blogdata())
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
  const posts = blogAllData.filter((post) => `${post.title} ${post.shortDescription}`.toLowerCase().includes(query.trim().toLowerCase()))

  return (
    <>
      <Helmet><title>Blog | Toynique Admin</title></Helmet>
      <Container maxWidth="xl">
        <PageHead title="Blog" note={`${blogAllData.length} posts`}>
          <Button variant="contained" component={Link} to="/dashboard/add-blog">New post</Button>
        </PageHead>
        <div className="tq-panel">
          <input type="search" className="tq-input" style={{ width: '100%' }} aria-label="Search posts" placeholder="Search posts by title or summary" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
        <div className="tq-table-wrap">
          <table className="tq-table">
            <thead><tr><th>Post</th><th>Created</th><th>Actions</th></tr></thead>
            <tbody>
              {posts.map((post) => (
                <tr key={post._id}>
                  <td className="tq-lead"><div className="tq-name"><img className="tq-banner" src={post.image} alt="" /><div><b>{post.title}</b><span className="tq-sub">{post.shortDescription}</span></div></div></td>
                  <td data-label="Created">{fDate(post.createdAt)}</td>
                  <td data-label="Actions"><div className="tq-actions"><Link className="tq-btn" to={`/dashboard/update-blog/${post._id}`}>Edit</Link><button type="button" className="tq-btn danger" onClick={() => blogdrop(post._id)}>Delete</button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
          {posts.length === 0 && <div className="tq-empty">No posts to show.</div>}
        </div>
      </Container>
    </>
  );
}
