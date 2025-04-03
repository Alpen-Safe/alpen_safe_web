import axios from "axios";

class BaseApi {
    private readonly baseUrl: string;
    constructor({ baseUrl }: { baseUrl: string }) {
        this.baseUrl = baseUrl;
    }

    private getFullUrl(path: string) {
        return `${this.baseUrl}${path}`;
    }
    
    async post<R, T>(path: string, data: R, headers: any = {}) {
        const res =  await axios.post(this.getFullUrl(path), data, { headers });
        return res.data as T;
    }

    async get<T> (path: string, headers: any = {}) {
        const res = await axios.get(this.getFullUrl(path), { headers });
        return res.data as T;
    }
}

export default BaseApi;