import axios from 'axios';

const apiClient = axios.create({
  baseURL: 'https://api.makecallsnp.com/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export default apiClient;