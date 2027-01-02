import React, { useEffect, useState } from "react";
import { Helmet } from 'react-helmet-async';
import { Container } from "@mui/material";
import ReactQuill from 'react-quill';
import axios from "axios";
import Swal from 'sweetalert2';
import { useSelector, useDispatch } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";
import { Modal } from "react-bootstrap";
import { CSSTransition } from 'react-transition-group';


import { productIssue } from '../utils/productIssue';
import { readPrice, changePrice, savePrice } from '../utils/productPricing';
import { Url, awsFileUrl } from "../url/url";
import PageHead from '../components/page/PageHead';
import ListingCheck from '../components/page/ListingCheck';
import 'react-quill/dist/quill.snow.css';
import EditorToolbar, { modules, formats } from "../utils/EditorToolbar";
import "../App.css"
import { productdata } from "../redux/slice/product";

function changeGallery(images, position, action, url) {
    const index = Number(position)
    if (!/^\d+$/.test(String(position)) || index > images.length) return null
    const next = [...images]
    if (action === 'remove') {
        if (images.length <= 1 || !images[index]) return null
        next.splice(index, 1)
    } else {
        if (!url || !['insert', 'replace'].includes(action)) return null
        if (action === 'replace' && !images[index]) return null
        next.splice(index, action === 'replace' ? 1 : 0, url)
    }
    return next
}

function samePhotos(original, latest) {
    return Boolean(original && latest && original._id === latest._id &&
        original.thumbnailImage === latest.thumbnailImage &&
        Array.isArray(original.images) && Array.isArray(latest.images) &&
        original.images.length === latest.images.length &&
        original.images.every((value, index) => value === latest.images[index]))
}

const UpdateProduct = () => {
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const { id } = useParams()
    const categoryAllData = useSelector(store => store.category.data)
    const subcategoryAllData = useSelector(store => store.subcategory.data)
    const subcharacterAllData = useSelector(store => store.subcharacter.data)
    const characterAllData = useSelector(store => store.character.data)
    const productAllData = useSelector(store => store.product.data)
    const [keyvalue, setKeyValue] = useState('');
    const [specificationvalue, setSpecificationValue] = useState("");
    const [otherValue, setOtherValue] = useState('');
    const [descriptionValue, setDescriptionValue] = useState("");
    const [loading, setLoading] = useState(false);
    const [original, setOriginal] = useState(null)
    const [formValue, setFormValue] = useState({})
    const [modalShow, setModalShow] = useState(false);


    const [uploadLoading, setUploadLoading] = useState(false);
    const [progressValue, setProgressValue] = useState(0);
    const [uploadStatus, setUploadStatus] = useState(false);


    const [multipleFileProgress, setMultipleFileProgress] = useState(0)
    const [totalfiles, setTotalFiles] = useState(0)
    const [totalUpload, setTotalUpload] = useState(0)
    const [multipleFileStatus, setMultipleFileStatus] = useState(false)

    const [updateImageLoading, setUpdateImageLoading] = useState(false)
    const [updateImageProgress, setUpdateImageProgress] = useState(0)
    // const [updateImageValue, setUpdateImageValue] = useState({
    //     imageLink: "https://toynique.s3.ap-south-1.amazonaws.com/products/1722433626929-1 copy 2.webp"
    // })
    const [updateImageValue, setUpdateImageValue] = useState({})


    const formHandle = (e) => {
        const { name, value } = e.target;
        setFormValue(current => ({
            ...current,
            [name]: value,
            ...(name === 'category' ? { subcategory: "" } : {}),
            ...(name === 'character' ? { subcharacter: "" } : {}),
        }));
    }
    const fileHandle = async (e) => {
        const files = e.target.files;
        const name = e.target.name;
        const uploadedFiles = [];
        setTotalFiles(files?.length);
        setTotalUpload(0);
        setMultipleFileProgress(0);
        setMultipleFileStatus(true);
        try {
            await Array.from(files).reduce(async (previousPromise, file, i) => {
                await previousPromise;
                if (file) {
                    const response = await axios.post(`${Url}/api/createPresignedUrl/products`, { fileName: file.name, fileType: file.type });
                    if (response.status === 200) {
                        const { preSignedUrl, key } = response?.data;
                    if (!preSignedUrl || !key) throw new Error('Incomplete upload response')
                        const responseFileSave = await axios.put(preSignedUrl, file, {
                            onUploadProgress: (progressEvent) => {
                                const progress = progressEvent.total ? Math.round((progressEvent.loaded * 100) / progressEvent.total) : 0;
                                setMultipleFileProgress(progress);
                            },
                        });

                        if (responseFileSave.status === 200) {
                            const fileUrl = `${awsFileUrl}/${key}`;
                            setTotalUpload(i + 1);
                            uploadedFiles.push(fileUrl);
                        } else {
                            throw new Error('File upload failed');
                        }
                    }
                }
            }, Promise.resolve());
            if (uploadedFiles.length !== files.length) throw new Error('Incomplete upload')
            setFormValue(current => ({
                ...current,
                [name]: name === 'images'
                    ? [...(Array.isArray(current[name]) ? current[name] : []), ...uploadedFiles]
                    : uploadedFiles,
            }));
            setMultipleFileStatus(false);
            setUploadStatus(true);
        } catch (error) {
            Swal.fire({ icon: 'error', title: 'Product image upload failed', text: error?.response?.data?.message || 'Please try again.' });
        } finally {
            setMultipleFileStatus(false);
            setProgressValue(0);
        }
    };


    const updateImageHandle = async (e) => {
        const file = e.target.files[0]
        const name = e.target.name
        setUpdateImageValue(current => ({ ...current, imageLink: '' }))
        setUpdateImageProgress(0)
        setUpdateImageLoading(true)
        
        
        try {
            if (file) {
                const response = await axios.post(`${Url}/api/createPresignedUrl/products`, { fileName: file.name, fileType: file.type })
                if (response.status === 200) {
                    const { preSignedUrl, key, fileType } = response?.data
                    if (!preSignedUrl || !key) throw new Error('Incomplete upload response')
                    const responseFileSave = await axios.put(preSignedUrl, file, {
                        onUploadProgress: (progressEvent) => {
                            const progress = progressEvent.total ? Math.round((progressEvent.loaded * 100) / progressEvent.total) : 0;
                            setUpdateImageProgress(progress)
                        },
                    })
                    if (responseFileSave.status === 200) {
                        const fileUrl = `${awsFileUrl}/${key}`
                        setUpdateImageValue(current => ({ ...current, [name]: fileUrl }))
                        setUpdateImageLoading(false)
                    }
                    else {
                        setUpdateImageLoading(false)
                    }
                    setUpdateImageLoading(false)
                }
                setUpdateImageLoading(false)
            }
        } catch (error) {
            setUpdateImageLoading(false)
            Swal.fire({ icon: 'error', title: 'Product image upload failed', text: error?.response?.data?.message || 'Please try again.' });
        }
        setUpdateImageLoading(false)
    }

    const thumbnailHandle = async (e) => {
        const file = e.target.files[0]
        const name = e.target.name
        setUploadLoading(true)
        try {
            if (file) {
                const response = await axios.post(`${Url}/api/createPresignedUrl/products`, { fileName: file.name, fileType: file.type })
                if (response.status === 200) {
                    const { preSignedUrl, key, fileType } = response?.data
                    if (!preSignedUrl || !key) throw new Error('Incomplete upload response')
                    const responseFileSave = await axios.put(preSignedUrl, file, {
                        onUploadProgress: (progressEvent) => {
                            const progress = progressEvent.total ? Math.round((progressEvent.loaded * 100) / progressEvent.total) : 0;
                            setProgressValue(progress)
                        },
                    })
                    if (responseFileSave.status === 200) {
                        const fileUrl = `${awsFileUrl}/${key}`
                        setFormValue(current => ({ ...current, [name]: fileUrl }))
                        setUploadStatus(true)
                        setUploadLoading(false)
                        setProgressValue(0)
                    }
                    else {
                        setUploadLoading(false)
                        setProgressValue(0)
                        setUploadStatus(false)
                    }
                    setUploadLoading(false)
                }
                setUploadLoading(false)
            }
        } catch (error) {
            setUploadLoading(false)
            Swal.fire({ icon: 'error', title: 'Thumbnail upload failed', text: error?.response?.data?.message || 'Please try again.' });
        }
        setUploadLoading(false)
    }
    const [pricing, setPricing] = useState(() => readPrice())
    const onPriceChange = ({ target: { name, value } }) => {
        setPricing(previous => changePrice(previous, name, value))
    }
    const submit = async (e) => {
        e.preventDefault()
        if (loading || uploadLoading || multipleFileStatus || updateImageLoading || formValue._id !== id) return
        const prices = savePrice(pricing)
        if (!prices) { Swal.fire('Enter a valid MRP and a sale price between ₹1 and MRP, with up to two decimal places.'); return }
        const issue = productIssue({ ...formValue, ...prices }, productAllData, id)
        if (issue) {
            Swal.fire({ icon: 'error', text: issue })
            return
        }
        setLoading(true)
        if (descriptionValue) {
            const { totalProduct, remainingProduct, inventoryHistory, _id, __v, ...details } = formValue
            const dataValue = { ...details, ...prices, sku: formValue.sku.trim(), "description": descriptionValue, "specification": specificationvalue, "keyFeature": keyvalue, "otherInfo": otherValue }
            try {
                const catalogue = await axios.get(`${Url}/product`, { timeout: 20000 })
                const latest = Array.isArray(catalogue.data) && catalogue.data.find(item => item._id === id)
                if (!samePhotos(original, latest) || original.updatedAt !== latest.updatedAt) {
                    setLoading(false)
                    Swal.fire({ icon: 'warning', title: 'Save paused', text: 'The product changed or could not be verified. Copy your edits and reload before saving.' })
                    return
                }
                if (!samePhotos(original, formValue)) dataValue.expectedImages = original.images;
                if (samePhotos(original, formValue)) {
                    delete dataValue.images
                    delete dataValue.thumbnailImage
                }
                await axios.post(`${Url}/product/update/${id}`, dataValue).then((data) => {
                    Swal.fire({
                        position: 'top-end',
                        icon: 'success',
                        title: 'Product updated',
                        showConfirmButton: false,
                        timer: 1500
                    })
                    setLoading(false)
                    dispatch(productdata())
                    navigate("/dashboard/products")
                })
            } catch (error) {
                Swal.fire({
                    position: 'top-end',
                    icon: 'error',
                    title: "Product update failed", text: error?.response?.data?.message || "Please retry.",
                    showConfirmButton: false,
                    timer: 1500
                })
                setLoading(false)
            }
        }
        else {
            setLoading(false)
            Swal.fire('All fields are required')
        }

    }
    const removeProductImgFunc = async (i) => {
        const images = changeGallery(formValue.images, i, 'remove')
        if (!images) {
            Swal.fire('Add another photo before removing the last one.')
            return
        }
        const result = await Swal.fire({ title: 'Remove this photo?', text: 'The change takes effect when you save the product.', showCancelButton: true, confirmButtonText: 'Remove' })
        if (result.isConfirmed) setFormValue(current => ({ ...current, images }))
    }

    const updateImageSubmit = (e) => {
        e.preventDefault()
        if (updateImageLoading || formValue._id !== id) return
        const { position, action = 'insert', imageLink } = updateImageValue
        const images = changeGallery(formValue.images, position, action, imageLink)
        if (!images) {
            Swal.fire('Choose a valid position and finish uploading the photo.')
            return
        }
        setFormValue(current => ({ ...current, images }))
        closeModal()
    }

    const closeModal = () => {
        if (updateImageLoading) return
        setModalShow(false)
        setUpdateImageValue({})
        setUpdateImageProgress(0)
    }
    const openModal = (e) => {
        e.preventDefault()
        setModalShow(true)
    }




    useEffect(() => {
        const response = productAllData.find(val => val._id === id)
        if (response && !original) {
            setOriginal(response)
            setPricing(readPrice(response))
            setFormValue({ ...response, ...response?.productSize, _id: response._id, images: Array.isArray(response.images) ? response.images : [] })
            setSpecificationValue(response.specification)
            setOtherValue(response.otherInfo)
            setDescriptionValue(response.description)
            setKeyValue(response.keyFeature)
        }
    }, [productAllData, id, original])
    return (
        <>
            <Helmet>
                <title> Update Product </title>
            </Helmet>


            <Container>
                <PageHead title="Edit toy" />
                {productAllData && formValue ?
                    <div className="tq-panel tq-form">
                        <form onSubmit={e => submit(e)}>
                            <div className="row">
                                <div className="col-12"><h2 className="tq-section">Name and summary</h2></div>
                                <div className="col-12 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Product Name</p>
                                        <input type="text" value={formValue.productName} name="productName" onChange={e => formHandle(e)} className="form-control" required />
                                    </div>
                                </div>
                                <div className="col-12 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Short description</p>
                                        <textarea className="form-control" value={formValue.shortDescription} name="shortDescription" onChange={e => formHandle(e)} rows="3" required />
                                    </div>
                                </div>
                                <div className="col-12"><h2 className="tq-section">Photos</h2></div>
                                <div className="col-lg-6 col-12 mb-4">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Thumbnail Image</p>
                                        <input type="file" disabled={loading || uploadLoading || multipleFileStatus || updateImageLoading} name="thumbnailImage" onChange={e => thumbnailHandle(e)} className="form-control" />
                                        <div className="d-flex justify-content-end gap-2 pt-2">
                                            {uploadLoading && progressValue && <progress className="flex-grow-1" value={progressValue} max="100" style={{ height: "5px" }} />}
                                            {/* {uploadStatus && <small className="fs-10 text-success">{uploadLoading ? `${progressValue} %` : 'success'} </small>}  */}
                                        </div>
                                    </div>
                                    <div className="mt-2">
                                        {/* <img src={`${oldThumbnailImage}`} alt="" style={{width: "100px"}} className="border rounded" />  */}
                                        <img src={`${formValue?.thumbnailImage}`} alt="" style={{ width: "70px" }} className="border rounded" />
                                    </div>
                                </div>



                                <div className="col-lg-6 col-12 mb-4">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Product Images</p>
                                        <small>Photo changes take effect when you save the product.</small>
                                        <input type="file" disabled={loading || uploadLoading || multipleFileStatus || updateImageLoading} name="images" multiple onChange={e => fileHandle(e)} className="form-control" />
                                        {totalfiles !== 0 &&
                                            <div className="d-flex justify-content-end gap-2 pt-2 align-items-center">
                                                <progress className="flex-grow-1 " value={(totalUpload / totalfiles) * 100} max="100" style={{ height: "5px" }} />

                                                <small className="fs-10 text-secondary w-max-content">{totalUpload}/{totalfiles}  </small>
                                                <small className="fs-10 text-success w-max-content">{((totalUpload / totalfiles) * 100).toFixed(1)} % </small>

                                            </div>}
                                    </div>
                                    <div className="mt-4 d-flex flex-wrap gap-4 align-items-center">
                                        {formValue?.images?.map((cv, i) => {
                                            return (
                                                <div className="position-relative" key={i}>
                                                    <img src={`${cv}`} alt="toynique" style={{ width: "70px" }} className="border rounded " />
                                                    <button className="position-absolute top-0 start-100 translate-middle  text-danger cursor-pointer fw-bold  bg-danger text-white remove rounded-circle border " type="button" disabled={uploadLoading || multipleFileStatus || loading} aria-label={`Remove photo ${i + 1}`} onClick={() => removeProductImgFunc(i)}>x</button>
                                                </div>
                                            )
                                        })}
                                        <div className="border rounded" style={{ width: "70px" }} >
                                            <button type="button" disabled={uploadLoading || multipleFileStatus || loading} aria-label="Insert or replace a photo" onClick={openModal} className="m-0 p-0 border-0 d-block w-100">
                                                <i className="fa-solid fa-plus fw-bold fs-1 w-100 text-add" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                                <div className="col-lg-6 col-12 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Image alt tag</p>
                                        <input type="text" value={formValue.altTag} name="altTag" onChange={e => formHandle(e)} className="form-control" required />
                                    </div>
                                </div>
                                <div className="col-lg-6 col-12">
                                    <div className="row">
                                        <div className="col-lg-4  mb-2">
                                            <div className="form-group">
                                                <p className="mb-0 fw-bold">MRP (<i className="fa-solid fa-indian-rupee-sign text-muted fa-sm" />)</p>
                                                <input type="number" step="0.01" min="0" value={pricing.mrp} name="mrp" onChange={onPriceChange} className="form-control" required />
                                            </div>
                                        </div>
                                        <div className="col-lg-4 mb-2">
                                            <div className="form-group">
                                                <p className="mb-0 fw-bold">Sale Price (<i className="fa-solid fa-indian-rupee-sign text-muted fa-sm" />)</p>
                                                <input type="number" step="0.01" min="0" value={pricing.salePrice} name="salePrice" onChange={onPriceChange} className="form-control" required />
                                            </div>
                                        </div>
                                        <div className="col-lg-4 mb-2">
                                            <div className="form-group">
                                                <p className="mb-0 fw-bold">Discount (%)</p>
                                                <input type="number" step="0.01" min="0" value={pricing.discount} name="discount" onChange={onPriceChange} className="form-control" required />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="col-lg-6 col-12">
                                    <div className="row">
                                        <div className="col-lg-3 col-md-6 mb-2">
                                            <div className="form-group">
                                                <p className="mb-0 fw-bold">Height</p>
                                                <input type="text" name="height" value={formValue?.height} onChange={e => formHandle(e)} className="form-control" required />
                                            </div>
                                        </div>
                                        <div className="col-lg-3 col-md-6 mb-2">
                                            <div className="form-group">
                                                <p className="mb-0 fw-bold">Width</p>
                                                <input type="text" name="width" value={formValue?.width} onChange={e => formHandle(e)} className="form-control" required />
                                            </div>
                                        </div>
                                        <div className="col-lg-3 col-md-6 mb-2">
                                            <div className="form-group">
                                                <p className="mb-0 fw-bold">Depth</p>
                                                <input type="text" name="depth" value={formValue?.depth} onChange={e => formHandle(e)} className="form-control" required />
                                            </div>
                                        </div>
                                        <div className="col-lg-3 col-md-6 mb-2">
                                            <div className="form-group">
                                                <p className="mb-0 fw-bold">Size</p>
                                                <select name="measurement" onChange={e => formHandle(e)} value={formValue?.measurement} className="form-select" required>
                                                    <option value="">choose</option>
                                                    <option value={"cm"} >cm</option>
                                                    <option value={"inch"} >inch</option>
                                                </select>
                                            </div>
                                        </div>

                                    </div>
                                </div>
                                <div className="col-12"><h2 className="tq-section">Stock and grouping</h2></div>
                                <div className="col-lg-6 col-12 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Total stock</p>
                                        <input type="number" value={formValue.totalProduct} name="totalProduct" className="form-control" readOnly /><small className="text-muted">Use Inventory Adjustments to change stock.</small>
                                    </div>
                                </div>
                                <div className="col-lg-6 col-12 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Category</p>
                                        <select name="category" value={formValue.category} onChange={e => formHandle(e)} className="form-select" required>
                                            <option value='' disabled={(formValue.category)}>Category Choose</option>
                                            {categoryAllData.map((cv, i) => {
                                                return (
                                                    <option value={cv.category} key={i}>{cv.category}</option>
                                                )
                                            })}
                                        </select>
                                    </div>
                                </div>
                                <div className="col-lg-6 col-12 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Subcategory</p>
                                        <select name="subcategory" value={formValue.subcategory} onChange={e => formHandle(e)} className="form-select" required>
                                            <option value='' > Choose</option>
                                            {subcategoryAllData.filter(val => val.category === formValue.category).map((value, i) => {
                                                return (
                                                    <option value={value.subcategory} key={i}>{value.subcategory}</option>
                                                )
                                            })}
                                        </select>
                                    </div>
                                </div>

                                <div className="col-lg-6 col-12 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Character</p>
                                        <select name="character" value={formValue.character} onChange={e => formHandle(e)} id="" className="form-select" required>
                                            <option value='' disabled={(formValue.character)} >Character Choose</option>
                                            {characterAllData.map((cv, i) => {
                                                return (
                                                    <option value={cv.character} key={i}>{cv.character}</option>
                                                )
                                            })}
                                        </select>
                                    </div>
                                </div>
                                <div className="col-lg-6 col-12 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Subcharacter</p>
                                        <select name="subcharacter" value={formValue.subcharacter} onChange={e => formHandle(e)} className="form-select" required>
                                            <option value='' > Choose</option>
                                            {formValue.character && subcharacterAllData.filter(val => val.character === formValue.character).map((value, i) => {
                                                return (
                                                    <option value={value.subcharacter} key={i}>{value.subcharacter}</option>
                                                )
                                            })}
                                        </select>
                                    </div>
                                </div>

                                <div className="col-lg-6 col-12 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Batch No.</p>
                                        <input type="text" value={formValue.batch} name="batch" onChange={e => formHandle(e)} className="form-control" required />
                                    </div>
                                </div>
                                <div className="col-lg-6 col-12 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">SKU No.</p>
                                        <input type="text" value={formValue.sku} name="sku" onChange={e => formHandle(e)} className="form-control" required />
                                    </div>
                                </div>
                                <div className="col-lg-6 col-12 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Replacement (days)</p>
                                        <input type="number" name="replacement" value={formValue.replacement} onChange={e => formHandle(e)} className="form-control" required />
                                    </div>
                                </div>
                                <div className="col-12"><h2 className="tq-section">What buyers read</h2></div>
                                <div className="col-12 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Description</p>
                                        <div className="text-editor bg-white rounded">
                                            <ReactQuill theme="snow" value={descriptionValue} onChange={setDescriptionValue} placeholder={"Write something awesome..."} />
                                        </div>
                                    </div>
                                </div>
                                <div className="col-12 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Key features</p>
                                        <div className="text-editor bg-white">
                                            <EditorToolbar />
                                            <ReactQuill theme="snow" value={keyvalue} onChange={setKeyValue} placeholder={"Write something awesome..."} modules={modules} formats={formats} />
                                        </div>
                                    </div>
                                </div>
                                <div className="col-12 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Specification</p>
                                        <div className="text-editor bg-white">
                                            <ReactQuill theme="snow" value={specificationvalue} onChange={setSpecificationValue} placeholder={"Write something awesome..."} />
                                        </div>
                                    </div>
                                </div>
                                <div className="col-12 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Other information</p>
                                        <div className="text-editor bg-white">
                                            <ReactQuill theme="snow" name="other_info" value={otherValue} onChange={setOtherValue} placeholder={"Write something awesome..."} />
                                        </div>
                                    </div>
                                </div>
                                <div className="col-12"><ListingCheck toy={formValue} /></div>
<div className="col-12 ">
                                    <div className="form-group text-end">
                                        <button className="btn btn-primary " type="submit" disabled={loading || uploadLoading || multipleFileStatus || updateImageLoading || formValue._id !== id}>{loading ? "saving..." : "Save product"}</button>
                                    </div>
                                </div>
                            </div>
                        </form>
                    </div>
                    : null}
            </Container>

            <CSSTransition
                in={modalShow}
                timeout={2000}
                classNames="modal-transition"
                unmountOnExit
            >
                <Modal show={modalShow} onHide={closeModal} centered>
                    <Modal.Header closeButton>
                        <Modal.Title>Update Product Images</Modal.Title>
                    </Modal.Header>
                    <Modal.Body>
                        <form onSubmit={e => updateImageSubmit(e)}>
                            <div className="form-group mb-3">
                                <p className="mb-1">Upload Image</p>
                                <input type="file" disabled={loading || uploadLoading || multipleFileStatus || updateImageLoading} accept="image/*" name="imageLink" onChange={e=>updateImageHandle(e)} className="form-control" required/>
                                <div className="d-flex justify-content-end gap-2 pt-2">
                                    {(updateImageProgress && updateImageProgress !== 100) ? <progress className="flex-grow-1" value={updateImageProgress} max="100" style={{ height: "5px" }} /> : null}
                                    {updateImageProgress ? <small className="fs-10 text-success">{updateImageLoading ? `${updateImageProgress} %` : updateImageValue.imageLink ? 'Uploaded' : 'Upload incomplete'} </small> : null} 
                                </div>
                            </div>
                            <div className="form-group mb-3">
                                <p className="mb-1">Photo action</p>
                                <select className="form-select mb-2" aria-label="Photo action" value={updateImageValue.action || 'insert'}
                                    onChange={({ target: { value } }) => setUpdateImageValue(current => ({ ...current, action: value, position: '' }))}>
                                    <option value="insert">Insert before position</option>
                                    <option value="replace">Replace at position</option>
                                </select>
                                <p>Choose image position</p>
                                <select name="position" className="form-select" value={updateImageValue.position ?? ''} onChange={({ target: { value } }) => setUpdateImageValue(current => ({ ...current, position: value }))} required >
                                    <option value="" disabled={updateImageValue.position}>Choose position</option>
                                    {formValue?.images?.map((imageValue, i) => {
                                        return (
                                            <option value={i} key={i}>{i + 1}</option>
                                        )
                                    })}
                                    {updateImageValue.action !== 'replace' && <option value={formValue?.images?.length}>At end</option>}
                                </select>
                            </div>
                            <div className="text-end">
                                <button type="submit" className="btn btn-primary" disabled={updateImageLoading || !updateImageValue.imageLink || formValue._id !== id}>Apply to draft</button>
                            </div>
                        </form>
                    </Modal.Body>
                </Modal>
            </CSSTransition>
        </>
    )
}

export default function ProductEditorRoute() {
    const { id } = useParams()
    const dispatch = useDispatch()
    const { data, isLoading, isError } = useSelector(state => state.product)
    const exists = data.some(item => item._id === id)
    if (!exists || isError) {
        return <Container>
            <p role="status">{isLoading ? 'Loading catalogue…' : isError ? 'Catalogue unavailable.' : 'Product not found.'}</p>
            <button type="button" disabled={isLoading} onClick={() => dispatch(productdata())}>Refresh</button>
        </Container>
    }
    return <UpdateProduct key={id} />
}
