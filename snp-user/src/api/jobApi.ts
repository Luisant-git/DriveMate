import apiClient from './axiosConfig';
import { sendOTP, verifyOTP } from './auth';

export { sendOTP, verifyOTP };

export const postJob = async (data: any) => {
  try {
    const res = await apiClient.post('/job-requirements', data);
    return { success: true, ...res.data };
  } catch (error: any) {
    return { success: false, message: error.response?.data?.message || 'Failed to post job' };
  }
};

export const getMyJobs = async () => {
  try {
    const res = await apiClient.get('/job-requirements/mine');
    return { success: true, jobs: res.data.jobs || res.data || [] };
  } catch (error: any) {
    return { success: false, jobs: [], message: error.response?.data?.message || 'Failed to fetch jobs' };
  }
};

export const closeJob = async (id: string) => {
  try {
    const res = await apiClient.patch(`/job-requirements/${id}/close`);
    return { success: true, ...res.data };
  } catch (error: any) {
    return { success: false, message: error.response?.data?.message || 'Failed to close job' };
  }
};

export const verifyJobOTP = async (phone: string, otp: string) => {
  try {
    const res = await apiClient.post('/auth/verify-otp-only', { phone, otp });
    return { success: true, ...res.data };
  } catch (error: any) {
    return { success: false, message: error.response?.data?.message || 'Invalid OTP' };
  }
};
