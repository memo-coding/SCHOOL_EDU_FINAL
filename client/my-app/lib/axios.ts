import axios from "axios";

const api = axios.create({
    baseURL: process.env.NEXT_PUBLIC_API_URL || "/api",
    timeout: 30000,
    headers: {
        "Content-Type": "application/json",
    },
});

function getToken(): string | null {
    if (typeof window === "undefined") return null;
    try {
        return localStorage.getItem("token");
    } catch {
        return null;
    }
}

function setToken(token: string | null) {
    if (typeof window === "undefined") return;
    try {
        if (token) {
            localStorage.setItem("token", token);
        } else {
            localStorage.removeItem("token");
        }
    } catch { /* ignore quota errors */ }
}

function getUser(): Record<string, unknown> | null {
    if (typeof window === "undefined") return null;
    try {
        const raw = localStorage.getItem("user");
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

function setUser(user: Record<string, unknown> | null) {
    if (typeof window === "undefined") return;
    try {
        if (user) {
            localStorage.setItem("user", JSON.stringify(user));
        } else {
            localStorage.removeItem("user");
        }
    } catch { /* ignore quota errors */ }
}

function clearAuth() {
    if (typeof window === "undefined") return;
    try {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
    } catch { /* ignore */ }
}

export { getToken, setToken, getUser, setUser, clearAuth };

// Mock initialization
const enableMocks =
    process.env.NEXT_PUBLIC_ENABLE_MOCKS === "true" ||
    (typeof window !== "undefined" && (() => { try { return localStorage.getItem("enableMocks") === "true"; } catch { return false; } })());

if (enableMocks && typeof window !== "undefined") {
    Promise.all([
        import("axios-mock-adapter"),
        import("./mockData")
    ]).then(([{ default: MockAdapter }, { setupMocks }]) => {
        const mock = new MockAdapter(api, { delayResponse: 500 });
        mock.onAny().passThrough();
        setupMocks(mock);
    });
}

api.interceptors.request.use(
    (config) => {
        if (typeof window !== "undefined") {
            const token = getToken();
            if (token) {
                config.headers.Authorization = `Bearer ${token}`;
            }

            const pathname = window.location.pathname;
            const parts = pathname.split('/').filter(Boolean);
            if (parts.length > 0 && !['dashboard', 'login', 'signup', 'forgot-password', 'reset-password'].includes(parts[0])) {
                config.headers['X-Organization-Slug'] = parts[0];
            }
        }
        return config;
    },
    (error) => Promise.reject(error)
);

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            if (typeof window !== "undefined") {
                clearAuth();
                if (!window.location.pathname.includes("/login")) {
                    window.location.href = "/login?expired=true";
                }
            }
        }
        if (error.response?.status === 403) {
            if (typeof window !== "undefined") {
                import("sonner").then(({ toast }) => {
                    toast.error(error.response?.data?.message || "Unauthorized access");
                });
            }
        }
        return Promise.reject(error);
    }
);

export default api;
