import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from 'axios';
import { Url } from '../../url/url';

export const orderdata = createAsyncThunk('orderdata', async (_, { rejectWithValue }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return [];
  }

  try {
    const response = await axios.get(`${Url}/api/order`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
  } catch (error) {
    return rejectWithValue(error?.response?.data?.message || 'Unable to load orders.');
  }
});

const OrderSlice = createSlice({
  name: "order data",
  initialState: {
    isLoading: false,
    isError: false,
    error: null,
    data: []
  },
  extraReducers: (builder) => {
    builder.addCase(orderdata.pending, (state) => {
      state.isLoading = true;
      state.isError = false;
      state.error = null;
    });
    builder.addCase(orderdata.fulfilled, (state, action) => {
      state.isLoading = false;
      state.data = Array.isArray(action.payload) ? action.payload : [];
    });
    builder.addCase(orderdata.rejected, (state, action) => {
      state.isLoading = false;
      state.isError = true;
      state.error = action.payload || action.error.message;
    });
  }
});

export default OrderSlice.reducer;
