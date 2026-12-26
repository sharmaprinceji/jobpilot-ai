
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { Request } from 'express';

import { AuthService } from './auth.service.js';

import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';

import { JwtAuthGuard } from './guards/jwt-auth.guard.js';

import { AuthenticatedUser } from './interfaces/authenticated-user.interface.js';
import { RequestMetadata } from './interfaces/request-metadata.interface.js';

type AuthenticatedRequest = Request & {
  user: AuthenticatedUser;
};

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() loginDto: LoginDto,
    @Req() request: Request,
  ) {
    const metadata: RequestMetadata = {
      userAgent: request.get('user-agent') ?? null,
      ipAddress: request.ip ?? null,
    };

    return this.authService.login(
      loginDto,
      metadata,
    );
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Body() refreshDto: RefreshTokenDto,
    @Req() request: Request,
  ) {
    const metadata: RequestMetadata = {
      userAgent: request.get('user-agent') ?? null,
      ipAddress: request.ip ?? null,
    };

    return this.authService.refresh(
      refreshDto.refreshToken,
      metadata,
    );
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  async logout(
    @Body() refreshDto: RefreshTokenDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.authService.logout(
      request.user.id,
      refreshDto.refreshToken,
    );
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  getProfile(@Req() request: AuthenticatedRequest) {
    return {
      message: 'User profile fetched successfully',
      user: request.user,
    };
  }
}
