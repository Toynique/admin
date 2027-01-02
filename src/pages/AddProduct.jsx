import React, { useState, useRef } from "react"
import { Helmet } from 'react-helmet-async';
import { Container, Dialog, DialogTitle, DialogContent, IconButton } from "@mui/material";
import ReactQuill from 'react-quill';
import axios from "axios";
import Swal from 'sweetalert2';
import { useNavigate } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";

import { readPrice, changePrice, savePrice } from '../utils/productPricing';
import { productIssue } from '../utils/productIssue';
import { Url, awsFileUrl } from "../url/url";
import PageHead from '../components/page/PageHead';
import ListingCheck from '../components/page/ListingCheck';
import 'react-quill/dist/quill.snow.css';
import EditorToolbar, { modules, formats } from "../utils/EditorToolbar";
import "../App.css"
import { productdata } from "../redux/slice/product";



const AddProduct = () => {


    const navigate = useNavigate()
    const dispatch = useDispatch()
    const productAllData = useSelector(store => store.product.data)
    const categoryAllData = useSelector(store => store.category.data)
    const subcategoryAllData = useSelector(store => store.subcategory.data)
    const characterAllData = useSelector(store => store.character.data)
    const subcharacterAllData = useSelector(store => store.subcharacter.data)
    const [keyvalue, setKeyValue] = useState('');
    const [specificationvalue, setSpecificationValue] = useState('');
    const [otherValue, setOtherValue] = useState('');
    const [descriptionValue, setDescriptionValue] = useState(''); 
    const [loading, setLoading] = useState(false)
    const [formValue, setFormValue] = useState({});
    const thumbnailInput = useRef(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [removedImage, setRemovedImage] = useState(null);
 


    const [uploadLoading, setUploadLoading] = useState(false);
    const [progressValue, setProgressValue] = useState(0);
    const [uploadStatus, setUploadStatus] = useState(false);


    const [multipleFileProgress, setMultipleFileProgress] = useState(0)
    const [totalfiles, setTotalFiles] = useState(0)
    const [totalUpload, setTotalUpload] = useState(0)
    const [multipleFileStatus, setMultipleFileStatus] = useState(false)

    const imageBusy = loading || uploadLoading || multipleFileStatus;
    const removeGallery = index => {
        if (imageBusy) return;
        setRemovedImage({ url: formValue.images[index], index });
        setFormValue(prev => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
    };
    const undoGallery = () => {
        if (imageBusy || !removedImage) return;
        setFormValue(prev => {
            const images = [...(prev.images || [])];
            images.splice(removedImage.index, 0, removedImage.url);
            return { ...prev, images };
        });
        setRemovedImage(null);
    };
    const removeThumbnail = () => {
        if (imageBusy) return;
        setFormValue(prev => ({ ...prev, thumbnailImage: '' }));
        setUploadStatus(false);
        if (thumbnailInput.current) thumbnailInput.current.value = '';
    };
    const moveGallery = (index, offset) => {
        if (imageBusy) return;
        setFormValue(prev => {
            const images = [...prev.images];
            const next = index + offset;
            if (next < 0 || next >= images.length) return prev;
            [images[index], images[next]] = [images[next], images[index]];
            return { ...prev, images };
        });
    };
    const formHandle = (e) => {
        const name = e.target.name
        const value = e.target.value 
        setFormValue(prev => ({ ...prev, [name]: value, ...(name === 'category' ? { subcategory: '' } : {}), ...(name === 'character' ? { subcharacter: '' } : {}) }))
    } 
    const fileHandle = async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length || imageBusy) return;
        e.target.value = '';
        const name = e.target.name;
        const uploadedFiles = [];
        setTotalFiles(files.length);
        setTotalUpload(0);
        setMultipleFileProgress(0);
        setMultipleFileStatus(true);
        try {
            await files.reduce(async (previousPromise, file, i) => {
                await previousPromise;
                if (file) {
                    const response = await axios.post(`${Url}/api/createPresignedUrl/products`, { fileName: file.name, fileType: file.type });
                    if (response.status === 200) {
                        const { preSignedUrl, key } = response?.data || {};
                        if (!preSignedUrl || !key) throw new Error('Incomplete upload authorization');
                        const responseFileSave = await axios.put(preSignedUrl, file, {
                            onUploadProgress: (progressEvent) => {
                                const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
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

            if (uploadedFiles.length !== files.length) throw new Error('Incomplete upload');
            setFormValue(prev => ({ ...prev, [name]: [...(prev[name] || []), ...uploadedFiles] }));

        } catch (error) {
            Swal.fire('Gallery upload failed. Please retry.');
        } finally {
            setMultipleFileStatus(false);
            setMultipleFileProgress(0);
        }
    };
    const thumbnailHandle = async (e) => {
        const file = e.target.files[0]
        const name = e.target.name
        if (!file || imageBusy) return;
        setFormValue(prev => ({ ...prev, [name]: '' }));
        setUploadStatus(false);
        setUploadLoading(true)
        try {
            if (file) {
                const response = await axios.post(`${Url}/api/createPresignedUrl/products`, { fileName: file.name, fileType: file.type })
                if (response.status === 200) {
                    const { preSignedUrl, key } = response?.data || {}
                    if (!preSignedUrl || !key) throw new Error('Incomplete upload authorization')
                    const responseFileSave = await axios.put(preSignedUrl, file, {
                        onUploadProgress: (progressEvent) => {
                            const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                            setProgressValue(progress)
                        },
                    })
                    if (responseFileSave.status === 200) {
                        const fileUrl = `${awsFileUrl}/${key}`
                        setFormValue(prev => ({ ...prev, [name]: fileUrl }))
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
            e.target.value = '';
            Swal.fire('Thumbnail upload failed. Please retry.');
            setUploadLoading(false)
        }
        setUploadLoading(false)
    }
    const [pricing, setPricing] = useState(() => readPrice())
    const onPriceChange = ({ target: { name, value } }) => {
        setPricing(previous => changePrice(previous, name, value))
    }

    const submit = async (e) => {
        e.preventDefault()
        if (multipleFileStatus || uploadLoading || loading) return;
        if (!formValue.thumbnailImage || !formValue.images?.length) {
            Swal.fire('Upload a thumbnail and at least one gallery image before saving.');
            return;
        }
        const prices = savePrice(pricing)
        if (!prices) {
            Swal.fire('Enter a valid MRP and a sale price between ₹1 and MRP, with up to two decimal places.')
            return
        }
        const issue = productIssue({ ...formValue, ...prices }, Array.isArray(productAllData) ? productAllData : [])
        if (issue) { Swal.fire({ icon: 'error', text: issue }); return }
        if (!/^\d+$/.test(String(formValue.totalProduct)) || !Number.isSafeInteger(Number(formValue.totalProduct))) { Swal.fire('Enter whole-number stock.'); return }
        setLoading(true)

        // const { productName, height, width, depth, measurement, mrp, salePrice, discount, totalProduct, category, subcategory, sku, batch, shortDescription, replacement, altTag, character, subcharacter } = formValue
        if (descriptionValue ) {
            const dataValue = { ...formValue, sku: formValue.sku.trim(), ...prices, "description": descriptionValue, "specification": specificationvalue, "keyFeature": keyvalue, "otherInfo": otherValue }
            try {
                await axios.post(`${Url}/product/add`, dataValue).then((data) => {
                    Swal.fire({
                        position: 'top-end',
                        icon: 'success',
                        title: 'Add Product Success',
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
                    title: error?.response?.data?.message || 'Product creation failed',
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
    return (
        <>
            <Helmet>
                <title> Dashboard: Blog | Minimal UI </title>
            </Helmet>


            <Container>
                <PageHead title="Add a toy" />
                <div className="tq-panel tq-form">
                    <form action="" onSubmit={e => submit(e)}>
                        <div className="row">
                            <div className="col-12"><h2 className="tq-section">Name and summary</h2></div>
                            <div className="col-12 mb-2">
                                <div className="form-group">
                                    <p className="mb-0 fw-bold">Product Name</p>
                                    <input type="text" name="productName" value={formValue.productName} onChange={e => formHandle(e)} className="form-control" required />
                                </div>
                            </div>
                            <div className="col-12 mb-2">
                                <div className="form-group">
                                    <p className="mb-0 fw-bold">Short description</p>
                                    <textarea className="form-control" name="shortDescription" value={formValue.shortDescription} onChange={e => formHandle(e)} rows="3" required />
                                </div>
                            </div>
                            <div className="col-lg-6 col-12 mb-2">
                                <div className="form-group">
                                    <p className="mb-0 fw-bold">Image Alt Tag</p>
                                    <input type="text" name="altTag" value={formValue.altTag} onChange={e => formHandle(e)} className="form-control" required />
                                </div>
                            </div>

                            <div className="col-12"><h2 className="tq-section">Photos</h2></div>
                            <div className="col-lg-6 col-12 mb-2">
                                <div className="form-group">
                                    <p className="mb-0 fw-bold">Thumbnail Image</p>
                                    <input type="file" name="thumbnailImage" ref={thumbnailInput} accept="image/*" disabled={imageBusy} onChange={e => thumbnailHandle(e)} className="form-control" required />
                                    {formValue.thumbnailImage && <div className="mt-2"><small className="d-block text-secondary mb-1">Thumbnail preview</small><button type="button" className="border-0 bg-transparent p-0" title="Enlarge thumbnail" aria-label="Enlarge thumbnail" onClick={() => setImagePreview({ url: formValue.thumbnailImage, label: "Primary thumbnail" })}><img src={formValue.thumbnailImage} alt="Product thumbnail preview" width="112" height="112" style={{ objectFit: "contain", borderRadius: 8, border: "1px solid #ddd" }} /></button><button type="button" className="btn btn-sm btn-outline-danger d-block mt-2" disabled={imageBusy} onClick={removeThumbnail} title="Remove thumbnail" aria-label="Remove thumbnail"><i className="fa-solid fa-trash-can" aria-hidden="true" /></button></div>}

                                    <div className="d-flex justify-content-end gap-2 pt-2">
                                        {uploadLoading && progressValue && <progress className="flex-grow-1" value={progressValue} max="100" style={{ height: "5px" }} />}

                                        {uploadStatus && <small className="fs-10 text-success">{uploadLoading ? `${progressValue} %` : 'success'} </small>}

                                    </div>
                                </div>
                            </div>
                            <div className="col-12 mb-2">
                                <div className="form-group">
                                    <p className="mb-0 fw-bold">Images</p>
                                    <input type="file" name="images" disabled={imageBusy} multiple accept="image/*" onChange={e => fileHandle(e)} className="form-control" />
                                    <p className="mt-2 mb-1" role="status">{formValue.images?.length || 0} gallery images retained</p>
                                    <small className="d-block text-secondary mb-2">Use the arrows to change the display order.</small>
                                    <div className="d-flex flex-wrap gap-2">
                                        {(formValue.images || []).map((url, index) => <div key={`${url}-${index}`} className="border rounded bg-white p-2">
                                            <small className="d-block text-secondary mb-1">Image {index + 1}</small><button type="button" className="border-0 bg-transparent p-0" title="Enlarge image" aria-label={`Enlarge gallery view ${index + 1}`} onClick={() => setImagePreview({ url, label: `Gallery image ${index + 1}` })}><img src={url} alt={`Gallery view ${index + 1}`} width="96" height="96" style={{ objectFit: "contain", borderRadius: 6 }} /></button>
                                            <div className="d-flex justify-content-between gap-1 mt-1">
                                                <button type="button" className="btn btn-sm btn-outline-secondary" title="Move earlier in product gallery" aria-label={`Move image ${index + 1} earlier`} disabled={imageBusy || index === 0} onClick={() => moveGallery(index, -1)}>←</button>
                                                <button type="button" className="btn btn-sm btn-outline-secondary" title="Move later in product gallery" aria-label={`Move image ${index + 1} later`} disabled={imageBusy || index === formValue.images.length - 1} onClick={() => moveGallery(index, 1)}>→</button>
                                            </div>
                                            <button type="button" className="btn btn-sm btn-outline-danger w-100 mt-1" aria-label={`Remove gallery image ${index + 1}`} disabled={imageBusy} onClick={() => removeGallery(index)} title="Remove image"><i className="fa-solid fa-trash-can" aria-hidden="true" /></button>
                                        </div>)}
                                    </div>
                                    {removedImage && <button type="button" className="btn btn-sm btn-outline-secondary mt-2" disabled={imageBusy} onClick={undoGallery}>Undo last removal</button>}
                                    {multipleFileStatus && <progress className=" w-100" value={multipleFileProgress} max="100" style={{ height: "5px" }} />}
                                    {totalfiles !== 0 &&
                                        <div className="d-flex justify-content-end gap-2 pt-2 align-items-center">
                                            <progress className="flex-grow-1 " value={(totalUpload / totalfiles) * 100} max="100" style={{ height: "5px" }} />

                                            <small className="fs-10 text-secondary w-max-content">Latest batch: {totalUpload}/{totalfiles}  </small>
                                            <small className="fs-10 text-success w-max-content">{((totalUpload / totalfiles) * 100).toFixed(1)} % </small>

                                        </div>}

                                </div>
                            </div>
                            <div className="col-12 mt-3 mb-3">
                                <div className="border rounded bg-white p-3">
                                    <h6 className="mb-3">Product pricing</h6>
                                    <div className="row">
                            <div className="col-md-4 col-12 mb-2">
                                <div className="form-group">
                                    <p className="mb-0 fw-bold">MRP (<i className="fa-solid fa-indian-rupee-sign text-muted fa-sm" />)</p>
                                    <input type="number" name="mrp" value={pricing.mrp} onChange={onPriceChange} min="1" step="0.01" className="form-control" required />
                                </div>
                            </div>
                            <div className="col-md-4 col-12 mb-2">
                                <div className="form-group">
                                    <p className="mb-0 fw-bold">Sale Price (<i className="fa-solid fa-indian-rupee-sign text-muted fa-sm" />)</p>
                                    <input type="number" name="salePrice" value={pricing.salePrice} onChange={onPriceChange} min="1" step="0.01" className="form-control" required />
                                </div>
                            </div>
                            <div className="col-md-4 col-12 mb-2">
                                <div className="form-group">
                                    <p className="mb-0 fw-bold">Discount (%)</p>
                                    <input type="number" name="discount" value={pricing.discount} onChange={onPriceChange} min="0" max="100" step="0.01" className="form-control" required />
                                </div>
                            </div>
                                    </div>
                                    <small className="text-secondary">Enter MRP, then change either sale price or discount to calculate the other automatically.</small>
                                </div>
                            </div>
                            <div className="col-lg-6 col-12">
                                <div className="row">
                                    <div className="col-lg-3 col-md-6 mb-2">
                                        <div className="form-group">
                                            <p className="mb-0 fw-bold">Height</p>
                                            <input type="height" name="height" value={formValue.height} onChange={e => formHandle(e)} className="form-control" required />
                                        </div>
                                    </div>
                                    <div className="col-lg-3 col-md-6 mb-2">
                                        <div className="form-group">
                                            <p className="mb-0 fw-bold">Width</p>
                                            <input type="width" name="width" value={formValue.width} onChange={e => formHandle(e)} className="form-control" required />
                                        </div>
                                    </div>
                                    <div className="col-lg-3 col-md-6 mb-2">
                                        <div className="form-group">
                                            <p className="mb-0 fw-bold">Depth</p>
                                            <input type="depth" name="depth" value={formValue.depth} onChange={e => formHandle(e)} className="form-control" required />
                                        </div>
                                    </div>
                                    <div className="col-lg-3 col-md-6 mb-2">
                                        <div className="form-group">
                                            <p className="mb-0 fw-bold">Size</p>
                                            <select name="measurement" value={formValue.measurement} onChange={e => formHandle(e)} className="form-select" required>
                                                <option value='' disabled={(formValue.measurement)} >Choose</option>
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
                                    <input type="number" name="totalProduct" value={formValue.totalProduct} onChange={e => formHandle(e)} className="form-control" required />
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
                                        <option value='' disabled={(formValue.subcategory)} > Choose</option>
                                        {formValue.category && subcategoryAllData.filter(val => val.category === formValue.category).map((value, i) => {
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
                                        <option disabled={(formValue.subcharacter)} value='' > Choose</option>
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
                                    <input type="text" name="batch" value={formValue.batch} onChange={e => formHandle(e)} className="form-control" required />
                                </div>
                            </div>
                            <div className="col-lg-6 col-12 mb-2">
                                <div className="form-group">
                                    <p className="mb-0 fw-bold">SKU No.</p>
                                    <input type="text" name="sku" value={formValue.sku} onChange={e => formHandle(e)} className="form-control" required />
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
                                    <button className="btn btn-primary" type="submit" disabled={loading || uploadLoading || multipleFileStatus}  >
                                        {loading ? "Saving..." : "Post"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </form>
                </div>
            </Container>
            <Dialog open={Boolean(imagePreview)} onClose={() => setImagePreview(null)} maxWidth="lg" fullWidth aria-labelledby="product-image-preview-title">
                <DialogTitle id="product-image-preview-title" sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
                    {imagePreview?.label || "Image preview"}
                    <IconButton aria-label="Close image preview" onClick={() => setImagePreview(null)}><span aria-hidden="true">×</span></IconButton>
                </DialogTitle>
                <DialogContent sx={{ textAlign: "center", backgroundColor: "#faf9f7" }}>
                    {imagePreview && <img src={imagePreview.url} alt={imagePreview.label} style={{ display: "block", margin: "0 auto", maxWidth: "100%", maxHeight: "75vh", objectFit: "contain" }} />}
                </DialogContent>
            </Dialog>
        </>
    )
}

export default AddProduct
