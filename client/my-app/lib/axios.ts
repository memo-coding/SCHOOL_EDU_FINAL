import type MockAdapter from 'axios-mock-adapter';
import axios from "axios";

const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL || "/api", // Base URL for all requests
    timeout: 20000,
    headers: {
        "Content-Type": "application/json",
    },
});

// Mock initialization
const enableMocks =
    process.env.NEXT_PUBLIC_ENABLE_MOCKS === "true" ||
    (typeof window !== "undefined" && localStorage.getItem("enableMocks") === "true");

if (enableMocks) {
    Promise.all([
        import("axios-mock-adapter"),
        import("./mockData")
    ]).then(([{ default: MockAdapter }, { setupMocks }]) => {
        const mock = new MockAdapter(api, { delayResponse: 500 });
        mock.onAny().passThrough();
        setupMocks(mock);
    });
}

// Add a request interceptor to include the token in headers
api.interceptors.request.use(
    (config) => {
        if (typeof window !== "undefined") {
            const token = localStorage.getItem("token");
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Add a response interceptor to handle 401 errors globally
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            if (typeof window !== "undefined") {
                localStorage.removeItem("token");
                localStorage.removeItem("user");
                // Avoid infinite redirect if already on login
                if (!window.location.pathname.includes("/login")) {
                    window.location.href = "/login?expired=true";
                }
            }
        }
        return Promise.reject(error);
    }
);

export default api;
