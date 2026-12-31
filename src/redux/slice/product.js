import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import { Url } from '../../url/url';

export const productdata = createAsyncThunk('productdata', async (_, { signal }) => {
  const { data } = await axios.get(`${Url}/product`, { signal, timeout: 20000 });
  if (!Array.isArray(data) || !data.every((item) => item?._id && (!item.category || typeof item.category === 'string'))) {
    throw new Error('Invalid product catalogue');
  }
  return data;
});

const ProductSlice = createSlice({
  name: 'product data',
  initialState: { isLoading: false, isError: false, data: [], requestId: null },
  extraReducers: (builder) => {
    builder.addCase(productdata.pending, (state, action) => {
      state.requestId = action.meta.requestId;
      state.isLoading = true;
      state.isError = false;
    });
    builder.addCase(productdata.fulfilled, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.isLoading = false;
      state.isError = false;
      state.data = action.payload;
      state.requestId = null;
    });
    builder.addCase(productdata.rejected, (state, action) => {
      if (state.requestId !== action.meta.requestId) return;
      state.isLoading = false;
      state.isError = true;
      state.requestId = null;
    });
  },
});

export default ProductSlice.reducer;
