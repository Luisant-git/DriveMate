import apiClient from './axiosConfig';

export const checkServiceAvailability = async (latitude: number, longitude: number) => {
  const response = await apiClient.get('/service-areas/check', {
    params: { latitude, longitude },
  });
  return response.data;
};
