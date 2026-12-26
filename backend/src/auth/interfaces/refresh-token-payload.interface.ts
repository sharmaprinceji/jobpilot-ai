export interface RefreshTokenPayload {
  sub: string;
  email: string;
  role: string;
  tokenType: 'refresh';
  jti: string;
}