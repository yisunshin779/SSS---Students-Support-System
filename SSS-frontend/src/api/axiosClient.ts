import axios from 'axios';

const DEFAULT_BASE_URL = 'http://localhost:8080';

const axiosClient = axios.create({
  baseURL: DEFAULT_BASE_URL,
  timeout: 6000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const setBackendBaseUrl = (url: string) => {
  axiosClient.defaults.baseURL = url.replace(/\/+$/, '');
};

export const getBackendBaseUrl = () => axiosClient.defaults.baseURL || DEFAULT_BASE_URL;

export default axiosClient;
