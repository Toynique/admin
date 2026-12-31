import React, { useEffect, useState }  from "react";
import { Helmet } from 'react-helmet-async';
import { Container  } from "@mui/material";
import ReactQuill from 'react-quill';
import axios from "axios";
import Swal from 'sweetalert2';
import { useSelector, useDispatch } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";


import { productIssue } from '../utils/productIssue';
import { readPrice, changePrice, savePrice } from '../utils/productPricing';
import { Url, awsFileUrl } from "../url/url";
import 'react-quill/dist/quill.snow.css';
import EditorToolbar, { modules, formats } from "../utils/EditorToolbar";
import "../App.css"
import { productdata } from "../redux/slice/product";

const EditProduct = () => { 
    const navigate = useNavigate()
    const dispatch = useDispatch()
    const {id} = useParams()
    const categoryAllData = useSelector(store => store.category.data) 
    const subcategoryAllData = useSelector(store => store.subcategory.data) 
    const subcharacterAllData = useSelector(store => store.subcharacter.data) 
    const characterAllData = useSelector(store => store.character.data) 
    const productAllData = useSelector(store => store.product.data)  
    const [keyvalue, setKeyValue] = useState('');
    const [specificationvalue, setSpecificationValue] = useState("");
    const [otherValue, setOtherValue] = useState('');
    const [descriptionValue, setDescriptionValue] = useState("");
    const [productName, setProductName] = useState('');
    const [pricing, setPricing] = useState(() => readPrice())
    const onPriceChange = ({ target: { name, value } }) => {
        setPricing(previous => changePrice(previous, name, value))
    }
    const [totalProduct, setTotalProduct] = useState('');
    const [subCategory, setSubCategory] = useState('');
    const [sku, setSku] = useState('');
    const [batch, setBatch] = useState('');
    const [thumbnailImage, setThumbnailImage] = useState('');
    const [oldThumbnailImage, setOldThumbnailImage] = useState('');
    const [images, setImages] = useState(''); 
    const [oldImages, setOldImages] = useState(''); 
     const [category, setCategory] = useState('');
     const [oldCategory, setOldCategory] = useState('');
     const [replacement, setReplacement] = useState('');
     const [height, setHeight] = useState('');
     const [width, setWidth] = useState('');
     const [depth, setDepth] = useState('');
     const [measurement, setMeasurement] = useState('');
     const [shortDescription, setShortDescription] = useState('');
     const [slug, setSlug] = useState('');
     const [type, setType] = useState('');
     const [loading, setLoading] = useState(false);


    //  const [altTag, setAltTag] = useState(false);
     const [formValue, setFormValue] = useState({})


     const formHandle = (e) => {
        const { name, value } = e.target;
        setFormValue((current) => ({ ...current, [name]: value, ...(name === "character" ? { subcharacter: "" } : {}) }));
     };

    const resolveImageUrl = (value) => {
        if (!value) return '';
        if (/^https?:\/\//i.test(value)) return value;
        return `${Url}/${String(value).replace(/^\/+/, '')}`;
    };

    const uploadProductImage = async (file) => {
        const response = await axios.post(`${Url}/api/createPresignedUrl/products`, { fileName: file.name, fileType: file.type });
        const { preSignedUrl, key } = response.data || {};
        if (!preSignedUrl || !key) throw new Error('Unable to create an image upload URL.');
        const uploaded = await axios.put(preSignedUrl, file, { headers: { 'Content-Type': file.type || 'application/octet-stream' } });
        if (uploaded.status < 200 || uploaded.status >= 300) throw new Error('Image upload failed.');
        return `${awsFileUrl}/${key}`;
    };

    const submit = async (e) => {
        e.preventDefault();
        if (loading || formValue._id !== id) return;
        const prices = savePrice(pricing);
        if (!prices) { Swal.fire('Enter a valid MRP and a sale price between ₹1 and MRP, with up to two decimal places.'); return; }
        const issue = productIssue({ ...prices, sku }, productAllData, id);
        if (issue) {
            Swal.fire({ icon: 'error', text: issue });
            return;
        }
        if (!productName.trim() || !subCategory.trim() || !sku.trim() || !batch.trim() || !category.trim() || !descriptionValue.trim() || !height || !width || !depth || !measurement || !shortDescription.trim() || (!oldThumbnailImage && !thumbnailImage) || (!oldImages.length && !(images && images.length)) || !formValue.character || !formValue.subcharacter) {
            Swal.fire('Please complete all required product fields.');
            return;
        }
        setLoading(true);
        try {
            const nextThumbnail = thumbnailImage ? await uploadProductImage(thumbnailImage) : oldThumbnailImage;
            const newlyUploadedImages = images && images.length ? await Promise.all(images.map(uploadProductImage)) : [];
            const payload = {
                productName: productName.trim(), slug: slug.trim(), ...prices,
                category, subcategory: subCategory, sku: sku.trim(), batch: batch.trim(),
                keyFeature: keyvalue, specification: specificationvalue, otherInfo: otherValue, description: descriptionValue,
                height, width, depth, measurement, shortDescription: shortDescription.trim(), replacement,
                altTag: formValue.altTag || '', thumbnailImage: nextThumbnail,
                images: [...(Array.isArray(oldImages) ? oldImages : []), ...newlyUploadedImages],
                expectedImages: Array.isArray(oldImages) ? oldImages : [],
                character: formValue.character || '', subcharacter: formValue.subcharacter || ''
            };
            await axios.post(`${Url}/product/update/${id}`, payload, { headers: { 'Content-Type': 'application/json' } });
            Swal.fire({ position: 'top-end', icon: 'success', title: 'Product Updated Successfully', showConfirmButton: false, timer: 1500 });
            dispatch(productdata());
            navigate('/dashboard/products');
        } catch (error) {
            Swal.fire({ position: 'top-end', icon: 'error', title: error?.response?.data?.message || error.message || 'Product update failed', showConfirmButton: true });
        } finally {
            setLoading(false);
        }
    };
    const editDataFilter = async()=>{
        const dt = productAllData.find(val => val._id === id)  
        if(dt){ 
        setFormValue(dt)
        setSpecificationValue(dt.specification)
        setOtherValue(dt.otherInfo)
        setDescriptionValue(String(dt.description ?? ''))
        setKeyValue(dt.keyFeature)
        setProductName(String(dt.productName ?? ''))
        setPricing(readPrice(dt))
        setTotalProduct(dt.totalProduct)
        setSubCategory(dt.subcategory || dt.subCategory || '')
        setSku(String(dt.sku ?? ''))
        setBatch(String(dt.batch ?? '')) 
        setOldThumbnailImage(dt.thumbnailImage) 
        setOldImages(Array.isArray(dt.images) ? dt.images : [])
        setCategory(String(dt.category ?? ''))
        setOldCategory(dt.category)
        setReplacement(dt.replacement)
        setHeight(dt.productSize?.height)
        setWidth(dt.productSize?.width)
        setDepth(dt.productSize?.depth)
        setMeasurement(dt.productSize?.measurement) 
        setShortDescription(String(dt.shortDescription ?? '')) 
        setSlug(String(dt.slug ?? ''))   
        setType(dt.type)   
        }
    }
    const thumbnailImagefunc = (file)=>{ 
        setThumbnailImage(file)
    }
    const imagesFunc = (files)=>{ 
        const fileArr = Object.values(files) 
        setImages(fileArr) 
    }
    useEffect(()=>{
        editDataFilter() 
    }, [productAllData, id])
  return (
    <>
    <Helmet>
        <title> Update Product Toynique </title>
    </Helmet>
 

        <Container>
            <div className="mb-4 text-primary">
                <h2 className="text-capitalize">Update product</h2>
            </div>  
            {productAllData ? 
            <div className="p-3 bg-light rounded shadow border">
                <form action="" onSubmit={submit}>
                    <div className="row">
                        <div className="col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Product Name</p>
                                <input type="text" value={productName} name="productName"  onChange={e=>setProductName(e.target.value)}  className="form-control" />
                            </div>
                        </div>
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Slug</p>
                                <input type="text" value={slug} name="slug"  onChange={e=>setSlug(e.target.value)}  className="form-control" />
                            </div>
                        </div> 
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Image alt tag</p>
                                <input type="text" value={formValue.altTag} name="altTag"  onChange={e=>formHandle(e)}  className="form-control" />
                            </div>
                        </div>
                        <div className="col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">short Description</p> 
                                <textarea className="form-control" value={shortDescription} name="shortDescription" onChange={e=>setShortDescription(e.target.value)}   rows="3" />
                            </div>
                        </div>
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Thumbnail Image</p>
                                <input type="file" name="thumbnailImage" onChange={e=>thumbnailImagefunc(e.target.files[0])} className="form-control" />
                            </div>
                            <div className="mt-2">
                                <img src={resolveImageUrl(oldThumbnailImage)} alt="" style={{width: "100px"}} className="border rounded" /> 
                            </div> 
                        </div>
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Images</p>
                                <input type="file" name="images" multiple onChange={e=>imagesFunc(e.target.files)} className="form-control" />
                            </div>
                            <div className="mt-2 d-flex flex-wrap">
                                {oldImages && oldImages.map((cv, i)=>{
                                    return(
                                        <div className="position-relative" key={i}>
                                        <img  src={resolveImageUrl(cv)} alt="" style={{width: "100px"}} className="border rounded me-1 mb-1"/>
                                        <span className="position-absolute top-0 end-0 text-danger">-</span> 
                                        </div>
                                    )
                                })}
                            </div> 
                        </div>
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">MRP (<i className="fa-solid fa-indian-rupee-sign text-muted fa-sm"/>)</p>
                                <input type="number" step="0.01" min="0" value={pricing.mrp} name="mrp" onChange={onPriceChange}  className="form-control"/>
                            </div>
                        </div>
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Sale Price (<i className="fa-solid fa-indian-rupee-sign text-muted fa-sm"/>)</p>
                                <input type="number" step="0.01" min="0" value={pricing.salePrice} name="salePrice" onChange={onPriceChange}  className="form-control"/>
                            </div>
                        </div>
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Discount (%)</p>
                                <input type="number" step="0.01" min="0" value={pricing.discount} name="discount" onChange={onPriceChange} className="form-control" />
                            </div>
                        </div>
                        <div className="col-lg-6 col-12">
                            <div className="row">
                                <div className="col-lg-3 col-md-6 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Height</p>
                                        <input type="height" name="height" value={height} onChange={e=>setHeight(e.target.value)}className="form-control" />
                                    </div>
                                </div> 
                                <div className="col-lg-3 col-md-6 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Width</p>
                                        <input type="width" name="width" value={width} onChange={e=>setWidth(e.target.value)} className="form-control" />
                                    </div>
                                </div> 
                                <div className="col-lg-3 col-md-6 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">Depth</p>
                                        <input type="depth" name="depth" value={depth} onChange={e=>setDepth(e.target.value)} className="form-control" />
                                    </div>
                                </div> 
                                <div className="col-lg-3 col-md-6 mb-2">
                                    <div className="form-group">
                                        <p className="mb-0 fw-bold">size</p> 
                                        <select name="measurement" onChange={e=>setMeasurement(e.target.value)} id="" className="form-select">
                                            <option value={measurement} >{measurement}</option> 
                                            <option value={"cm"} >cm</option> 
                                            <option value={"inch"} >inch</option> 
                                        </select>
                                    </div>
                                </div>  
                                
                            </div> 
                        </div> 
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Total Product</p>
                                <input type="number" value={totalProduct} name="totalProduct" className="form-control" readOnly /><small className="text-muted">Use Inventory Adjustments to change stock.</small>
                            </div>
                        </div> 
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Category</p>
                                <select name="category"   value={category} onChange={e=>{ setCategory(e.target.value); setSubCategory("") }} id="" className="form-select">
                                    <option defaultValue={category} >{category}</option>
                                    {categoryAllData.map((cv, i)=>{
                                        return(
                                            <option value={cv.category} key={i}>{cv.category}</option>
                                        )
                                    })}
                                </select>
                            </div>
                        </div>
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Sub Category</p>
                                <select name="subCategory" value={subCategory} onChange={e=>setSubCategory(e.target.value)} required className="form-select">
                                <option value="">Select subcategory</option>
                                {category ? 
                                <>
                                {subcategoryAllData.filter(val => val.category === category).map((value, i)=>{
                                    return(
                                        <option value={value.subcategory} key={i}>{value.subcategory}</option>
                                    )
                                })}
                                </> 
                                : null} 
                                </select>
                            </div>
                        </div>
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">character</p>
                                <select name="character" value={formValue.character}   onChange={e=>formHandle(e)} id="" className="form-select" required>
                                    {/* <option defaultValue={category} >{category}</option> */}
                                    {characterAllData.map((cv, i)=>{
                                        return(
                                            <option value={cv.character} key={i}>{cv.character}</option>
                                        )
                                    })}
                                </select>
                            </div>
                        </div>
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Sub Character</p>
                                <select name="subcharacter" value={formValue.subcharacter || ''} onChange={e=>formHandle(e)} id="" className="form-select" required> 
                                <option value="">Select subcharacter</option>
                                {formValue.character && subcharacterAllData.filter(val => val.character === formValue.character).map((value, i)=>{
                                    return(
                                        <option value={value.subcharacter} key={i}>{value.subcharacter}</option>
                                    )
                                })} 
                                </select>
                            </div>
                        </div>
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Type</p>
                                <select name="type" onChange={e=>setType(e.target.value)} id="" className="form-select"> 
                                <option value={type} disabled={type} selected className="text-capitalize" >{type}</option>  
                                <option value ="big">Big</option> 
                                <option value ="small">Small</option> 
                                
                                </select>
                            </div>
                        </div> 
                        
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Batch No.</p>
                                <input type="text" value={batch} name="batch" onChange={e=>setBatch(e.target.value)} className="form-control" />
                            </div>
                        </div>
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">SKU No.</p>
                                <input type="text" value={sku} name="sku" onChange={e=>setSku(e.target.value)} className="form-control" />
                            </div>
                        </div>
                        <div className="col-lg-6 col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Replacement (days)</p>
                                <input type="number" name="replacement" value={replacement} onChange={e=>setReplacement(e.target.value)}className="form-control" />
                            </div>
                        </div>
                        <div className="col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Descrption</p>
                                <div className="text-editor bg-white rounded">
                                <ReactQuill   theme="snow" value={descriptionValue} onChange={setDescriptionValue} placeholder={"Write something awesome..."}  />
                                </div>
                            </div>
                        </div>
                        <div className="col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">key features</p>
                                <div className="text-editor bg-white">
                                <EditorToolbar />
                                <ReactQuill   theme="snow" value={keyvalue} onChange={setKeyValue} placeholder={"Write something awesome..."} modules={modules} formats={formats} />
                                </div>
                            </div>
                        </div>
                        <div className="col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Specification</p>
                                <div className="text-editor bg-white">
                                <ReactQuill   theme="snow" value={specificationvalue} onChange={setSpecificationValue} placeholder={"Write something awesome..."}  />
                                </div>
                            </div>
                        </div>
                        <div className="col-12 mb-2">
                            <div className="form-group">
                                <p className="mb-0 fw-bold">Other Info</p>
                                <div className="text-editor bg-white"> 
                                <ReactQuill  theme="snow" name="other_info" value={otherValue} onChange={setOtherValue} placeholder={"Write something awesome..."}  />
                                </div>
                            </div>
                        </div>
                        <div className="col-12 ">
                            <div className="form-group text-end">
                                <button className="btn btn-primary " type="submit" disabled={loading || formValue._id !== id}>{loading ? "saving..." : "Post"}</button>
                            </div>
                        </div>
                    </div>
                </form>
            </div> 
            : null}
        </Container>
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
    return <EditProduct key={id} />
}
