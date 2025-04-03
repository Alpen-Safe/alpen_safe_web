import BaseApi from "./base-api";

type UserXPub = {
    xpub: string;
    path: string;
    device: string;
    label: string | null;
}

type Create2of3WalletRequest = {
    walletName: string;
    userXPubs: UserXPub[];
}

type Create2of3WalletResponse = {
    walletId: string;
    walletDescriptor: string;
}

class BackendApi extends BaseApi {
    constructor({ baseUrl }: { baseUrl: string }) {
        super({ baseUrl });
    }

    private authHeader(jwt: string) {
        return {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${jwt}`
        }
    }

    create2of3Wallet = (request: Create2of3WalletRequest, sessionJwt: string) => 
        this.post<Create2of3WalletRequest, Create2of3WalletResponse>('/user/wallet/create/2-of-3', request, this.authHeader(sessionJwt));
}

export default BackendApi;