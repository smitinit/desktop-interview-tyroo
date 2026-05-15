export interface TokenResponse {
  token: string;
  room: string;
  identity: string;
  interview_token?: string;
  username?: string;
  rejoined?: boolean;
}
