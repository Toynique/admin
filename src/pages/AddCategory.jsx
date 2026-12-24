import React, { useState } from "react";
import axios from "axios";
import Swal from "sweetalert2";
import { useDispatch, useSelector } from "react-redux";
import { Helmet } from "react-helmet-async";
import { Container } from "@mui/material";
import { useNavigate } from "react-router-dom";
import "react-quill/dist/quill.snow.css";
import "../App.css";
import { Url } from "../url/url";
import { categorydata } from "../redux/slice/category";
import { subcategorydata } from "../redux/slice/subcategory";

const AddCategory = () => {
  const categoryalldata = useSelector((store) => store.category.data);
  const [formValue, setFormValue] = useState({});
  const [statusValue, setStatusValue] = useState("1");
  const [subCategoryData, setSubCategoryData] = useState({});
  const [catLoading, setCatLoading] = useState(false);
  const [subCatLoading, setSubCatLoading] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const formhandle = (e) => {
    const { name, value } = e.target;
    setFormValue({ ...formValue, [name]: value.toLowerCase() });
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!formValue.category?.trim()) {
      Swal.fire("Category name is required");
      return;
    }
    setCatLoading(true);
    try {
      await axios.post(`${Url}/api/category/create`, { category: formValue.category.trim() });
      await dispatch(categorydata());
      setFormValue({});
      Swal.fire({ position: "top-end", icon: "success", title: "Category created successfully", showConfirmButton: false, timer: 1500 });
      navigate("/dashboard/category");
    } catch (error) {
      console.error("Category creation failed", error);
      Swal.fire("Unable to create category", error?.response?.data?.message || "Please try again.");
    } finally {
      setCatLoading(false);
    }
  };

  const subcategoryformhandle = (e) => {
    const { name, value } = e.target;
    setSubCategoryData({ ...subCategoryData, [name]: value.toLowerCase() });
  };

  const subCategorySubmit = async (e) => {
    e.preventDefault();
    const data = { ...subCategoryData, status: statusValue };
    if (!data.category?.trim() || !data.subcategory?.trim()) {
      Swal.fire("All fields are required");
      return;
    }
    setSubCatLoading(true);
    try {
      await axios.post(`${Url}/api/subcategory/create`, {
        ...data,
        category: data.category.trim(),
        subcategory: data.subcategory.trim()
      });
      await dispatch(subcategorydata());
      setSubCategoryData({});
      Swal.fire({ position: "top-end", icon: "success", title: "Subcategory created successfully", showConfirmButton: false, timer: 1500 });
      navigate("/dashboard/category");
    } catch (error) {
      console.error("Subcategory creation failed", error);
      Swal.fire("Unable to create subcategory", error?.response?.data?.message || "Please try again.");
    } finally {
      setSubCatLoading(false);
    }
  };

  return (
    <>
      <Helmet><title>Add Category</title></Helmet>
      <Container className="mb-5 card px-3 py-4">
        <div className="mb-4 text-primary"><h2 className="text-capitalize">Add new Category</h2></div>
        <form onSubmit={submit}>
          <div className="row align-items-end">
            <div className="col-lg-4 col-12 mb-2">
              <div className="form-group">
                <p className="mb-0 fw-bold">Category Name</p>
                <input type="text" name="category" value={formValue.category || ""} onChange={formhandle} className="form-control" required />
              </div>
            </div>
            <div className="col-lg-4 col-12 mb-2">
              <button className="btn btn-primary" type="submit" disabled={catLoading}>{catLoading ? "Saving..." : "Save"}</button>
            </div>
          </div>
        </form>
      </Container>
      <Container className="mb-5 card px-3 py-4">
        <div className="mb-4 text-primary"><h2 className="text-capitalize">Add new Sub Category</h2></div>
        <form onSubmit={subCategorySubmit}>
          <div className="row align-items-end">
            <div className="col-lg-3 col-md-6 col-12 mb-2">
              <div className="form-group">
                <p className="mb-0 fw-bold">Choose Category</p>
                <select name="category" value={subCategoryData.category || ""} className="form-select" onChange={subcategoryformhandle} required>
                  <option value="" disabled>Select</option>
                  {categoryalldata.map((value) => <option value={value.category} key={value._id}>{value.category}</option>)}
                </select>
              </div>
            </div>
            <div className="col-lg-3 col-md-6 col-12 mb-2">
              <div className="form-group">
                <p className="mb-0 fw-bold">Sub Category Name</p>
                <input type="text" className="form-control" name="subcategory" value={subCategoryData.subcategory || ""} onChange={subcategoryformhandle} required />
              </div>
            </div>
            <div className="col-lg-3 col-md-6 col-12 mb-2">
              <div className="form-group">
                <p className="mb-0 fw-bold">Status</p>
                <select name="status" value={statusValue} onChange={(e) => setStatusValue(e.target.value)} className="form-select">
                  <option value="1">Active</option>
                  <option value="0">Inactive</option>
                </select>
              </div>
            </div>
            <div className="col-lg-3 col-md-6 col-12 mb-2">
              <button className="btn btn-primary" type="submit" disabled={subCatLoading}>{subCatLoading ? "Saving..." : "Save"}</button>
            </div>
          </div>
        </form>
      </Container>
    </>
  );
};

export default AddCategory;
