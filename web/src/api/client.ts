const SERVER_URL = import.meta.env.VITE_API_URL as string;

export async function sendHTTPRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
    const token = localStorage.getItem("token");

    const response = await fetch(`${SERVER_URL}${path}`, {
        ...options,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...options.headers,
        },
    });

    if (response.status === 401) {
        localStorage.removeItem("token");   // token is expired or invalid
        // optionally send the user to the login page: window.location.href = "/login";
    }
    if (!response.ok){
        const msg = await response.text();
        throw new Error(msg || `HTTP ${response.status}`);
    }
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
}