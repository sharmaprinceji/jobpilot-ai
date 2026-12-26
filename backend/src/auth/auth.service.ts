
import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { JwtService, type JwtSignOptions } from '@nestjs/jwt';

import * as bcrypt from 'bcrypt';

import {
  createHash,
  randomUUID,
} from 'node:crypto';

import { PrismaService } from '../prisma/prisma.service.js';

import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';

import { RequestMetadata } from './interfaces/request-metadata.interface.js';
import { RefreshTokenPayload } from './interfaces/refresh-token-payload.interface.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  // --------------------------------------------------
  // REGISTER
  // --------------------------------------------------

  async register(registerDto: RegisterDto) {
    const email = registerDto.email.trim().toLowerCase();

    const existingUser =
      await this.prismaService.client.orm.public.User
        .where({ email })
        .first();

    if (existingUser) {
      throw new ConflictException(
        'An account with this email already exists',
      );
    }

    const passwordHash = await bcrypt.hash(
      registerDto.password,
      12,
    );

    const user =
      await this.prismaService.client.orm.public.User
        .select('id', 'email', 'role', 'status', 'createdAt')
        .create({
          email,
          passwordHash,
        });

    return {
      message: 'Account registered successfully',
      user,
    };
  }

  // --------------------------------------------------
  // LOGIN
  // --------------------------------------------------

  async login(
    loginDto: LoginDto,
    metadata: RequestMetadata,
  ) {
    const email = loginDto.email.trim().toLowerCase();

    const user =
      await this.prismaService.client.orm.public.User
        .where({ email })
        .first();

    if (!user) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    const passwordMatched = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (!passwordMatched) {
      throw new UnauthorizedException(
        'Invalid email or password',
      );
    }

    if (user.status !== 'ACTIVE') {
      throw new ForbiddenException(
        'Your account is not active',
      );
    }

    const tokens = await this.generateTokenPair(user);

    // Store only the refresh token hash.
    await this.createRefreshSession(
      user.id,
      tokens.refreshToken,
      tokens.refreshExpiresAt,
      metadata,
    );

    return {
      message: 'Login successful',
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      tokenType: 'Bearer',
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        status: user.status,
      },
    };
  }

  // --------------------------------------------------
  // REFRESH TOKEN ROTATION
  // --------------------------------------------------

  async refresh(
    refreshToken: string,
    metadata: RequestMetadata,
  ) {
    const refreshSecret =
      this.configService.getOrThrow<string>(
        'JWT_REFRESH_SECRET',
      );

    let payload: RefreshTokenPayload;

    try {
      payload =
        await this.jwtService.verifyAsync<RefreshTokenPayload>(
          refreshToken,
          {
            secret: refreshSecret,
          },
        );
    } catch {
      throw new UnauthorizedException(
        'Invalid or expired refresh token',
      );
    }

    if (
      payload.tokenType !== 'refresh' ||
      !payload.sub ||
      !payload.jti
    ) {
      throw new UnauthorizedException(
        'Invalid refresh token',
      );
    }

    const oldTokenHash = this.hashToken(refreshToken);

    // Rotation is atomic. The row lock prevents two
    // concurrent requests from reusing the same token.
    return this.prismaService.client.transaction(
      async (tx) => {
        const session =
          await tx.orm.public.RefreshSession
            .where({
              tokenHash: oldTokenHash,
            })
            .forUpdate()
            .first();

        if (
          !session ||
          session.userId !== payload.sub ||
          session.revokedAt !== null ||
          session.expiresAt.getTime() <= Date.now()
        ) {
          throw new UnauthorizedException(
            'Refresh session is invalid or revoked',
          );
        }

        const user =
          await tx.orm.public.User
            .where({
              id: payload.sub,
            })
            .first();

        if (!user || user.status !== 'ACTIVE') {
          throw new UnauthorizedException(
            'User account is unavailable',
          );
        }

        const tokens = await this.generateTokenPair(user);

        // Revoke the old session.
        await tx.orm.public.RefreshSession
          .where({
            tokenHash: oldTokenHash,
          })
          .updateFirst({
            revokedAt: new Date(),
          });

        // Save the new refresh session.
        await tx.orm.public.RefreshSession.create({
          userId: user.id,
          tokenHash: this.hashToken(tokens.refreshToken),
          expiresAt: tokens.refreshExpiresAt,
          revokedAt: null,
          userAgent: metadata.userAgent ?? null,
          ipAddress: metadata.ipAddress ?? null,
        });

        return {
          message: 'Token refreshed successfully',
          accessToken: tokens.accessToken,
          refreshToken: tokens.refreshToken,
          tokenType: 'Bearer',
        };
      },
    );
  }

  // --------------------------------------------------
  // LOGOUT
  // --------------------------------------------------

  async logout(
    userId: string,
    refreshToken: string,
  ) {
    const tokenHash = this.hashToken(refreshToken);

    await this.prismaService.client.orm.public.RefreshSession
      .where({
        userId,
        tokenHash,
        revokedAt: null,
      })
      .updateFirst({
        revokedAt: new Date(),
      });

    return {
      message: 'Logout successful',
    };
  }

  // --------------------------------------------------
  // GENERATE ACCESS + REFRESH TOKENS
  // --------------------------------------------------

  private async generateTokenPair(user: {
    id: string;
    email: string;
    role: string;
  }) {
    const accessPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      tokenType: 'access' as const,
    };

    const accessToken =
      await this.jwtService.signAsync(accessPayload);

    const refreshExpiresIn =
      this.configService.get<string>(
        'JWT_REFRESH_EXPIRES_IN',
      ) ?? '7d';

    const refreshSecret =
      this.configService.getOrThrow<string>(
        'JWT_REFRESH_SECRET',
      );

    const refreshExpiresInMs =
      this.parseDuration(refreshExpiresIn);

    const refreshPayload: RefreshTokenPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
      tokenType: 'refresh',
      jti: randomUUID(),
    };

    const refreshToken =
      await this.jwtService.signAsync(
        refreshPayload,
        {
          secret: refreshSecret,
          expiresIn:
            refreshExpiresIn as JwtSignOptions['expiresIn'],
        },
      );

    return {
      accessToken,
      refreshToken,
      refreshExpiresAt: new Date(
        Date.now() + refreshExpiresInMs,
      ),
    };
  }

  // --------------------------------------------------
  // CREATE REFRESH SESSION
  // --------------------------------------------------

  private async createRefreshSession(
    userId: string,
    refreshToken: string,
    expiresAt: Date,
    metadata: RequestMetadata,
  ) {
    await this.prismaService.client.orm.public.RefreshSession
      .create({
        userId,
        tokenHash: this.hashToken(refreshToken),
        expiresAt,
        revokedAt: null,
        userAgent: metadata.userAgent ?? null,
        ipAddress: metadata.ipAddress ?? null,
      });
  }

  // --------------------------------------------------
  // HASH REFRESH TOKEN
  // --------------------------------------------------

  private hashToken(token: string): string {
    return createHash('sha256')
      .update(token)
      .digest('hex');
  }

  // --------------------------------------------------
  // PARSE TOKEN EXPIRATION
  // Supports: 30s, 15m, 1h, 7d
  // --------------------------------------------------

  private parseDuration(duration: string): number {
    const match = /^(\d+)(s|m|h|d)$/.exec(duration);

    if (!match) {
      throw new Error(
        'Invalid JWT refresh expiration format',
      );
    }

    const value = Number(match[1]);
    const unit = match[2];

    const multipliers: Record<string, number> = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000,
    };

    return value * multipliers[unit];
  }
}
