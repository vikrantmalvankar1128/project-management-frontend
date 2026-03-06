import axios from "axios"

const api = axios.create({
    baseURL: "http://backend.test:8000/api"
});

export default api;
