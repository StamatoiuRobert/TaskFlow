const SERVER_URL = import.meta.env.VITE_API_URL as string;

export async function sendHTTPRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(`${SERVER_URL}${path}`, {
        ...options,
        headers: {"Content-Type": "application/json", ...options.headers}
    });
    if(!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json() as Promise<T>;
}

