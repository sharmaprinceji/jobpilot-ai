
import {
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';

import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';

import { ExtractJwt, Strategy } from 'passport-jwt';

import { PrismaService } from '../../prisma/prisma.service.js';

import { JwtPayload } from '../interfaces/jwt-payload.interface.js';
import { AuthenticatedUser } from '../interfaces/authenticated-user.interface.js';

@Injectable()
export class JwtStrategy extends PassportStrategy(
    Strategy,
    'jwt',
) {
    constructor(
        configService: ConfigService,
        private readonly prismaService: PrismaService,
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: configService.getOrThrow<string>(
                'JWT_ACCESS_SECRET',
            ),
        });
    }

    async validate(
        payload: JwtPayload,
    ): Promise<AuthenticatedUser> {
        if (
            !payload.sub ||
            !payload.email ||
            !payload.role ||
            payload.tokenType !== 'access'
        ) {
            throw new UnauthorizedException(
                'Invalid access token',
            );
        }

        const user =
            await this.prismaService.client.orm.public.User
                .where({ id: payload.sub })
                .first();

        if (!user || user.status !== 'ACTIVE') {
            throw new UnauthorizedException(
                'User account is unavailable',
            );
        }

        return {
            id: user.id,
            email: user.email,
            role: user.role,
            status: user.status,
        };
    }
}
