import axios from 'axios';

const API = 'https://api.makecallsnp.com/api/auth';

const authAxios = axios.create({
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

export const sendOTP = async (phone: string) => {
  try {
    const cleanPhone = phone.replace(/\D/g, '');
    const response = await authAxios.post('/send-otp', { phone: cleanPhone }, { baseURL: API });
    return { success: true, ...response.data };
  } catch (error: any) {
    return {
      success: false,
      message: error.response?.data?.message || error.message || 'Unable to connect to server',
    };
  }
};

export const testApiConnection = async () => {
  try {
    await fetch('https://api.makecallsnp.com');
    return true;
  } catch {
    return false;
  }
};

export const verifyOTP = async (phone: string, otp: string) => {
  try {
    const cleanPhone = phone.replace(/\D/g, '');
    const response = await authAxios.post('/verify-otp', { phone: cleanPhone, otp: otp.trim() }, { baseURL: API });
    return { success: true, ...response.data };
  } catch (error: any) {
    return {
      success: false,
      message: error.response?.data?.message || error.message || 'Invalid OTP',
    };
  }
};
