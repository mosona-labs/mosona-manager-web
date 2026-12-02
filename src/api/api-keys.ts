import { baseAPI, type ResponseInterface } from './base';

export const apiKeyScopes = [
    'server:read',
    'monitor:read',
    'category:read',
    'alert:read',
    'alert:write',
    'server:create',
    'server:update',
    'server:delete',
] as const;

export type APIKeyScope = (typeof apiKeyScopes)[number];

export type APIKey = {
    id: number;
    team_id: number;
    name: string;
    prefix: string;
    scopes: APIKeyScope[];
    effective_scopes: APIKeyScope[];
    ip_allowlist: string[];
    created_at: string;
    expires_at: string | null;
    revoked_at: string | null;
    last_used_at: string | null;
};

export type APIKeyChanges = {
    name: string;
    scopes?: APIKeyScope[];
    ip_allowlist: string[];
};

const path = '/v1/user/api-keys';

class APIKeys extends baseAPI {
    list() {
        return this.getData<ResponseInterface<APIKey[]>>(path);
    }

    scopes(teamID: number) {
        return this.getData<ResponseInterface<APIKeyScope[]>>(`${path}/scopes?team_id=${teamID}`);
    }

    create(teamID: number, settings: APIKeyChanges, expiresAt?: string | null) {
        return this.postData<ResponseInterface<{ key: APIKey; token: string }>>(
            path,
            { team_id: teamID, ...settings, expires_at: expiresAt },
            false
        );
    }

    update(id: number, settings: APIKeyChanges) {
        return this.patchData<ResponseInterface<APIKey>>(`${path}/${id}`, settings);
    }

    revoke(id: number) {
        return this.deleteData<ResponseInterface>(`${path}/${id}`);
    }
}

export default new APIKeys();
