import { All, Controller, Req, Res } from '@nestjs/common';
import { toNodeHandler } from 'better-auth/node';
import { auth } from './auth';
import { Public } from './public.decorator';
import type { Request, Response } from 'express';

@Controller()
export class AuthController {
  // Better-Auth owns sign-in/up, session, and email verification. These must
  // be reachable without an existing session, so the whole handler is public.
  @All('/api/auth/*path')
  @Public()
  async handleAuth(@Req() req: Request, @Res() res: Response) {
    return toNodeHandler(auth)(req, res);
  }
}
