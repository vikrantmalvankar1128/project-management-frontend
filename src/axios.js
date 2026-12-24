import axios from "axios"
import { apiErrorMessage } from "./validation";
import { retryAxiosRequest, shouldRetryRequest } from "./retry";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || (import.meta.env.PROD ? "/api" : "http://127.0.0.1:8000/api"),
});

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        if (shouldRetryRequest(error)) {
            return retryAxiosRequest(api, error);
        }

        if (error.response?.status === 429) {
            error.response.data = {
                ...(error.response.data || {}),
                message: apiErrorMessage(error, "Too many requests. Please wait and try again."),
            };
        }
        return Promise.reject(error);
    }
);

export default api;
