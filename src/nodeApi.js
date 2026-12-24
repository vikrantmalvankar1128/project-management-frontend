import axios from "axios"
import { apiErrorMessage } from "./validation";
import { retryAxiosRequest, shouldRetryRequest } from "./retry";

const nodeApi = axios.create({
    baseURL: import.meta.env.VITE_NODE_API_URL || (import.meta.env.PROD ? "https://pmnode.self-developed.com" : "http://127.0.0.1:3001"),
});

nodeApi.interceptors.response.use(
    (response) => response,
    async (error) => {
        if (shouldRetryRequest(error)) {
            return retryAxiosRequest(nodeApi, error);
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

export default nodeApi;
