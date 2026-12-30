import apiClient from './axiosConfig';

export const getProfile = async () => {
  try {
    const response = await apiClient.get('https://api.makecallsnp.com/api/auth/profile');
    return response.data;
  } catch {
    return null;
  }
};

export const updateProfile = async (profileData: any) => {
  try {
    const response = await apiClient.put('https://api.makecallsnp.com/api/auth/profile', profileData);
    return { success: true, ...response.data };
  } catch (error: any) {
    return { success: false, message: error.response?.data?.message || 'Network error' };
  }
};

export const deleteAccount = async () => {
  try {
    await apiClient.delete('https://api.makecallsnp.com/api/auth/delete');
    return { success: true };
  } catch (error) {
    return { success: false };
  }
};

export const logout = async () => {
  try {
    await apiClient.post('/auth/logout');
    return { success: true };
  } catch (error) {
    return { success: false };
  }
};