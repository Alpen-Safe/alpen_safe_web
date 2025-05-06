import BaseApi from "./base-api";
import { createClient } from "@/utils/supabase/client";
import { Database } from "@/database.types";
import { SupabaseClient } from "@supabase/supabase-js";

type UserXPub = {
    xpub: string;
    path: string;
    device: string;
    masterFingerprint: string | null;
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

type HandOutAddressRequest = {
    isChange: boolean;
    amount: number;
}

type HandOutAddress = {
    address: string;
    addressIndex: number;
    change: boolean;
}

type InitiateTransactionRequest = {
    receivers: Recipient[];
    feePerByte: number;
}

type Recipient = {
    address: string;
    value: number;
}


type InitiateTransactionResponse = {
    internalTransactionId: string;
    psbtBase64: string;
}

class BackendApi extends BaseApi {
    private supabase: SupabaseClient<Database>;
    constructor({ baseUrl }: { baseUrl: string }) {
        super({ baseUrl });
        this.supabase = createClient();
    }

    private async authHeader() {
        const { data: { session } } = await this.supabase.auth.getSession();
        if (!session?.access_token) {
            throw new Error('No session found');
        }

        return {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`
        }
    }

    post = async <R, T>(path: string, data: R, headers: any = {}) => {
        const authHeaders = await this.authHeader();
        return super.post<R, T>(path, data, { ...authHeaders, ...headers });
    }

    create2of3Wallet = (request: Create2of3WalletRequest) => 
        this.post<Create2of3WalletRequest, Create2of3WalletResponse>('/user/wallet/create/2-of-3', request);

    handOutAddress = (walletId: string, request: HandOutAddressRequest) => 
        this.post<HandOutAddressRequest, HandOutAddress[]>(`/user/wallet/${walletId}/addresses/handout`, request);


    scanWallet = (walletId: string) => 
        this.post<object, void>(`/user/wallet/${walletId}/scan`, {});

    initiateTransaction = (walletId: string, request: InitiateTransactionRequest) =>
        this.post<InitiateTransactionRequest, InitiateTransactionResponse>(`/user/wallet/${walletId}/tx/initiate`, request);
}

export default BackendApi;