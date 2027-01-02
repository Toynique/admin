import { useMemo, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Modal } from 'react-bootstrap';
import { CSSTransition } from 'react-transition-group';

import Swal from 'sweetalert2'
import axios from 'axios'
// @mui
import { Button, Container } from '@mui/material';

// components
import PageHead from '../components/page/PageHead';
import { Url, awsFileUrl } from '../url/url';
import { categorydata } from '../redux/slice/category'
import { subcategorydata } from '../redux/slice/subcategory'
import 'bootstrap/dist/css/bootstrap.min.css';
import { characterdata } from '../redux/slice/character';
import { subcharacterdata } from '../redux/slice/subcharacter';
// import './ModalExample.css';

const Category = () => {
  const dispatch = useDispatch()
  const categoryalldata = useSelector(store => store.category.data)
  const subcategoryalldata = useSelector(store => store.subcategory.data)
  const characteralldata = useSelector(store => store.character.data)
  const subcharacteralldata = useSelector(store => store.subcharacter.data)
  const [activeModal, setActiveModal] = useState(null);
  const [loading, setLoading] = useState(false);
  const [formValue, setFormValue] = useState({});
  const [pathValue, setPathValue] = useState({});
  const [fileErrMsg, setFileErrMsg] = useState("")

  const [uploadLoading, setUploadLoading] = useState(false);
  const [progressValue, setProgressValue] = useState(0);
  const [uploadStatus, setUploadStatus] = useState(false);


  const openModal = (modalName, path, data = null) => {
    setFileErrMsg('');
    setUploadStatus(false);
    setActiveModal(modalName);
    setPathValue(path)
    if (data && data !== null) {
      setFormValue(data)
    }
  }
  const closeModal = () => {
    if (uploadLoading) return;
    setActiveModal(null);
    setFormValue({})
  };
  const isModalOpen = (modalName) => {
    return activeModal === modalName;
  };
  const formHandle = (e) => {
    const name = e.target.name
    const value = e.target.value
    const lowerValue = value.toLowerCase();
    setFormValue(current => ({ ...current, [name]: lowerValue }))
  }
  const fileHandle = (e) => {
    setFileErrMsg('')
    const name = e.target.name
    const file = e.target.files[0]
    if (file && file.size < 100000) {
      setFormValue({ ...formValue, [name]: file })
    } else {
      setFileErrMsg('Please keep file size less than 100 kb')
    }
  }
  const deleteFunc = async (path) => {
    Swal.fire({
      title: 'Are you sure?',
      text: "You want delete this subcategory",
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Yes, delete it!'
    }).then(async (result) => {
      if (result.isConfirmed) {
        await axios.delete(`${Url}${path}`).then(() => {
          Swal.fire({
            position: 'top-end',
            icon: 'success',
            title: 'Item Delete Successfully',
            showConfirmButton: false,
            timer: 1000
          })
          dispatch(categorydata())
          dispatch(subcategorydata())
          dispatch(characterdata())
          dispatch(subcharacterdata())
        }).catch((error) => {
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
  const formSubmit = async (e) => {
    e.preventDefault();
    setLoading(true)
    try {
      await axios.post(`${Url}${pathValue}`, formValue).then((e) => {
        Swal.fire({
          position: 'top-end',
          icon: 'success',
          title: 'Create Success',
          showConfirmButton: false,
          timer: 1500
        })
        setFormValue({})
        setPathValue('')
        setLoading(false)
        dispatch(categorydata())
        dispatch(subcategorydata())
        dispatch(characterdata())
        dispatch(subcharacterdata())
        closeModal()
      })
    } catch (error) {
      setLoading(false)
      Swal.fire({ icon: 'error', title: 'Unable to save category changes', text: error?.response?.data?.message || 'Please try again.' });
    }
    setLoading(false)
  }
  const bannerUpdate = async (e) => {
    e.preventDefault();
    setLoading(true)
    try {
      await axios.post(`${Url}${pathValue}`, formValue).then((e) => {
        Swal.fire({
          position: 'top-end',
          icon: 'success',
          title: 'Create Success',
          showConfirmButton: false,
          timer: 1500
        })
        setFormValue({})
        setPathValue('')
        setLoading(false)
        dispatch(categorydata())
        dispatch(subcategorydata())
        dispatch(characterdata())
        dispatch(subcharacterdata())
        closeModal()
      })
    } catch (error) {
      setLoading(false)
      Swal.fire({ icon: 'error', title: 'Unable to update category or banner', text: error?.response?.data?.message || 'Please try again.' });
    }
    setLoading(false)
  }
  const bannerFileHandle = async (e) => {
    const file = e.target.files?.[0]
    const name = e.target.name
    if (!file) return
    const targetApi = activeModal === 'categoryBanner' ? 'category' : activeModal === 'characterBanner' ? 'character' : undefined
    if (!targetApi) return
    setUploadLoading(true)
    setUploadStatus(false)
    setProgressValue(0)
    setFileErrMsg('')
    setFormValue(current => ({ ...current, [name]: '' }))
    try {
      if (file.size >= 1000000) throw new Error('Please keep the image file smaller than 1 MB.')
      const response = await axios.post(`${Url}/api/createPresignedUrl/${targetApi}`, { fileName: file.name, fileType: file.type })
      const { preSignedUrl, key } = response.data || {}
      if (response.status !== 200 || !preSignedUrl || !key) throw new Error('Upload authorization response was incomplete.')
      const uploaded = await axios.put(preSignedUrl, file, {
        headers: { 'Content-Type': file.type },
        onUploadProgress: progressEvent => {
          if (progressEvent.total) setProgressValue(Math.round((progressEvent.loaded * 100) / progressEvent.total))
        }
      })
      if (uploaded.status !== 200) throw new Error('The image upload was not confirmed.')
      setFormValue(current => ({ ...current, [name]: `${awsFileUrl}/${key}` }))
      setUploadStatus(true)
    } catch (error) {
      setFormValue(current => ({ ...current, [name]: '' }))
      setFileErrMsg(error.message || 'Banner upload failed. Please try again.')
      await Swal.fire({ icon: 'error', title: 'Banner upload failed', text: error?.response?.data?.message || error.message || 'Please try again.' })
    } finally {
      setUploadLoading(false)
      setProgressValue(0)
    }
  }


  return (
    <>
      <Helmet>
        <title> Category </title>
      </Helmet>

      <Container maxWidth="xl">
        <PageHead title="Categories" note="How toys are grouped on the website." />
        <div className="tq-head">
          <h2 className="tq-h2">Categories</h2>
          <div className="tq-actions">
            <Button variant="contained" onClick={() => openModal('category', '/api/category/create')}>Add category</Button>
            {categoryalldata.length > 0 && <Button variant="outlined" onClick={() => openModal('subcategory', '/api/subcategory/create')}>Add subcategory</Button>}
          </div>
        </div>
        {categoryalldata.length === 0 && <div className="tq-panel tq-empty">Nothing here yet.</div>}
        <div className="tq-grid">
          {categoryalldata.map((item) => {
            const children = (subcategoryalldata || []).filter(child => child.category === item.category);
            return (
              <div className="tq-card" key={item._id}>
                <header>
                  <div><h3>{item.category}</h3><span className="tq-sub">Subcategories: {children.length}</span></div>
                  <div className="tq-actions">
                    <button type="button" className="tq-btn" onClick={() => openModal('categoryBanner', `/api/category/banner/${item._id}`)}>Banner</button>
                    {children.length === 0 && <button type="button" className="tq-btn danger" onClick={() => deleteFunc(`/api/category/delete/${item._id}`)}>Delete</button>}
                  </div>
                </header>
                {item.imageUrl && <img src={item.imageUrl} alt="" />}
                <ul>
                  {children.map(child => (
                    <li key={child._id}>
                      <span>{child.subcategory}</span>
                      <div className="tq-actions">
                        <button type="button" className="tq-btn" onClick={() => openModal('subcategory', `/api/subcategory/update/${child._id}`, { category: child.category, subcategory: child.subcategory })}>Edit</button>
                        <button type="button" className="tq-btn danger" onClick={() => deleteFunc(`/api/subcategory/delete/${child._id}`)}>Remove</button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
        <div className="tq-head">
          <h2 className="tq-h2">Characters</h2>
          <div className="tq-actions">
            <Button variant="contained" onClick={() => openModal('character', '/api/character/create')}>Add character</Button>
            {characteralldata.length > 0 && <Button variant="outlined" onClick={() => openModal('subcharacter', '/api/subcharacter/create')}>Add subcharacter</Button>}
          </div>
        </div>
        {characteralldata.length === 0 && <div className="tq-panel tq-empty">Nothing here yet.</div>}
        <div className="tq-grid">
          {characteralldata.map((item) => {
            const children = (subcharacteralldata || []).filter(child => child.character === item.character);
            return (
              <div className="tq-card" key={item._id}>
                <header>
                  <div><h3>{item.character}</h3><span className="tq-sub">Subcharacters: {children.length}</span></div>
                  <div className="tq-actions">
                    <button type="button" className="tq-btn" onClick={() => openModal('characterBanner', `/api/character/banner/${item._id}`)}>Banner</button>
                    {children.length === 0 && <button type="button" className="tq-btn danger" onClick={() => deleteFunc(`/api/character/delete/${item._id}`)}>Delete</button>}
                  </div>
                </header>
                {item.imageUrl && <img src={item.imageUrl} alt="" />}
                <ul>
                  {children.map(child => (
                    <li key={child._id}>
                      <span>{child.subcharacter}</span>
                      <div className="tq-actions">
                        <button type="button" className="tq-btn" onClick={() => openModal('subcharacter', `/api/subcharacter/update/${child._id}`, { character: child.character, subcharacter: child.subcharacter })}>Edit</button>
                        <button type="button" className="tq-btn danger" onClick={() => deleteFunc(`/api/subcharacter/delete/${child._id}`)}>Remove</button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </Container>


      <CSSTransition
        in={isModalOpen('category')}
        timeout={300}
        classNames="modal-transition"
        unmountOnExit
      >
        <Modal show={isModalOpen('category')} onHide={closeModal} centered>
          <Modal.Header closeButton>
            <Modal.Title>Add Category</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <form action="" onSubmit={(e) => formSubmit(e)}>
              <div className="form-group mb-2">
                <p className='mb-1'>Category</p>
                <input type="text" name="category" value={formValue && formValue.category} className='form-control' onChange={e => formHandle(e)} placeholder='enter category name' />
              </div>
              <div className="form-group text-end ">
                <button className='btn btn-primary' type='submit' disabled={loading} >{!loading ? "Save" : "Saving..."}</button>
              </div>
            </form>
          </Modal.Body>
        </Modal>
      </CSSTransition>

      <CSSTransition
        in={isModalOpen('subcategory')}
        timeout={2000}
        classNames="modal-transition"
        unmountOnExit
      >
        <Modal show={isModalOpen('subcategory')} onHide={closeModal} centered>
          <Modal.Header closeButton>
            <Modal.Title>Add Subcategory</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <form action="" onSubmit={(e) => formSubmit(e)}>
              <div className="form-group mb-2">
                <p className='mb-1'>Subcateogry</p>
                <select name="category" id="" value={formValue && formValue.category} className='form-select' onChange={e => formHandle(e)} required>
                  <option value="">choose</option>
                  {categoryalldata && categoryalldata.map(categoryValue => {
                    return (
                      <option value={categoryValue.category} key={categoryValue._id}>{categoryValue.category}</option>
                    )
                  })}
                </select>
              </div>
              <div className="form-group mb-2">
                <p className='mb-1'>Category</p>
                <input type="text" name="subcategory" value={formValue && formValue.subcategory} className='form-control' onChange={e => formHandle(e)} placeholder='enter category name' required />
              </div>
              <div className="form-group text-end ">
                <button className='btn btn-primary' type='submit' disabled={loading} >{!loading ? "Save" : "Saving..."}</button>
              </div>
            </form>
          </Modal.Body>
        </Modal>
      </CSSTransition>

      <CSSTransition
        in={isModalOpen('character')}
        timeout={300}
        classNames="modal-transition"
        unmountOnExit
      >
        <Modal show={isModalOpen('character')} onHide={closeModal} centered>
          <Modal.Header closeButton>
            <Modal.Title>Character</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <form action="" onSubmit={(e) => formSubmit(e)}>
              <div className="form-group mb-2">
                <p className='mb-1'>character</p>
                <input type="text" name="character" value={formValue && formValue.character} className='form-control' onChange={e => formHandle(e)} placeholder='enter character name' />
              </div>
              <div className="form-group text-end ">
                <button className='btn btn-primary' type='submit' disabled={loading} >{!loading ? "Save" : "Saving..."}</button>
              </div>
            </form>
          </Modal.Body>
        </Modal>
      </CSSTransition>

      <CSSTransition
        in={isModalOpen('subcharacter')}
        timeout={2000}
        classNames="modal-transition"
        unmountOnExit
      >
        <Modal show={isModalOpen('subcharacter')} onHide={closeModal} centered>
          <Modal.Header closeButton>
            <Modal.Title>Add Subcharacter</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <form action="" onSubmit={(e) => formSubmit(e)}>
              <div className="form-group mb-2">
                <p className='mb-1'>Subcateogry</p>
                <select name="character" id="" value={formValue && formValue.character} className='form-select' onChange={e => formHandle(e)} required>
                  <option value="">choose</option>
                  {characteralldata && characteralldata.map(characterValue => {
                    return (
                      <option value={characterValue.character} key={characterValue._id}>{characterValue.character}</option>
                    )
                  })}
                </select>
              </div>
              <div className="form-group mb-2">
                <p className='mb-1'>Category</p>
                <input type="text" name="subcharacter" value={formValue && formValue.subcharacter} className='form-control' onChange={e => formHandle(e)} placeholder='enter category name' required />
              </div>
              <div className="form-group text-end ">
                <button className='btn btn-primary' type='submit' disabled={loading} >{!loading ? "Save" : "Saving..."}</button>
              </div>
            </form>
          </Modal.Body>
        </Modal>
      </CSSTransition>


      <CSSTransition
        in={isModalOpen('categoryBanner')}
        timeout={2000}
        classNames="modal-transition"
        unmountOnExit
      >
        <Modal show={isModalOpen('categoryBanner')} onHide={closeModal} centered>
          <Modal.Header closeButton>
            <Modal.Title>Update category Banner Image</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <form action="" onSubmit={(e) => bannerUpdate(e)}>
              <div className="form-group mb-3">
                <p className='mb-1'>Category Banner</p>
                <input type="file" accept="image/*" name='bannerImage' className='form-control' placeholder='Upload Banner Image' onChange={e => bannerFileHandle(e)} required />
                <small className='text-danger'>{fileErrMsg}</small>
                <div className="d-flex justify-content-end gap-2 pt-2">
                  {uploadLoading && progressValue && <progress className="flex-grow-1" value={progressValue} max="100" style={{ height: "5px" }} />}

                  {uploadStatus && <small className="fs-10 text-success">{uploadLoading ? `${progressValue} %` : 'success'} </small>}

                </div>
              </div>
              <div className="form-group text-end ">
                <button className='btn btn-primary' type='submit' disabled={Boolean(fileErrMsg) || loading || uploadLoading || !formValue.bannerImage} >{!loading ? "Save" : "Saving..."}</button>
              </div>
            </form>
          </Modal.Body>
        </Modal>
      </CSSTransition>


      <CSSTransition
        in={isModalOpen('characterBanner')}
        timeout={2000}
        classNames="modal-transition"
        unmountOnExit
      >
        <Modal show={isModalOpen('characterBanner')} onHide={closeModal} centered>
          <Modal.Header closeButton>
            <Modal.Title>Update Character Banner Image</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <form action="" onSubmit={(e) => bannerUpdate(e)}>
              <div className="form-group mb-3">
                <p className='mb-1'>character Banner</p>
                <input type="file" accept="image/*" name='bannerImage' className='form-control' placeholder='Upload Banner Image' onChange={e => bannerFileHandle(e)} required />
                <small className='text-danger'>{fileErrMsg}</small>

                <div className="d-flex justify-content-end gap-2 pt-2">
                  {uploadLoading && progressValue && <progress className="flex-grow-1" value={progressValue} max="100" style={{ height: "5px" }} />}

                  {uploadStatus && <small className="fs-10 text-success">{uploadLoading ? `${progressValue} %` : 'success'} </small>}

                </div>
              </div>
              <div className="form-group text-end ">
                <button className='btn btn-primary' type='submit' disabled={fileErrMsg || loading || !formValue.bannerImage} >{!loading ? "Save" : "Saving..."}</button>
              </div>
            </form>
          </Modal.Body>
        </Modal>
      </CSSTransition>

      {/* <CSSTransition
        in={isModalOpen('categoryBanner')}
        timeout={2000}
        classNames="modal-transition"
        unmountOnExit
      >
        <Modal show={isModalOpen('categoryBanner')} onHide={closeModal} centered> 
          <Modal.Header closeButton>
            <Modal.Title>Add Subcharacter</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <form action="" onSubmit={(e)=>bannerUpdate(e)}>
            <div className="form-group mb-2"> 
                <p className='mb-1'>Subcateogry</p>  
            </div>
            <div className="form-group mb-3"> 
                <p className='mb-1'>Category Banner</p> 
                <input type="file" accept="image/*" name='bannerImage' className='form-control' placeholder='Upload Banner Image' onChange={e=>fileHandle(e)}  required/>
                
                <small className='text-danger'>{fileErrMsg}</small>
            </div>
            <div className="form-group text-end "> 
                <button className='btn btn-primary' type='submit' disabled={fileErrMsg ||loading} >{!loading?"Save":"Saving..."}</button>
            </div>
            </form>
          </Modal.Body>
        </Modal> 
      </CSSTransition> */}

    </>
  );
}


export default Category
