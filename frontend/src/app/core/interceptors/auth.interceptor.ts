import { Injectable } from '@angular/core';
import {
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth.service';

@Injectable()
export class AuthInterceptor implements HttpInterceptor {
  constructor(private authService: AuthService) {}

  intercept(
    req: HttpRequest<unknown>,
    next: HttpHandler
  ): Observable<HttpEvent<unknown>> {
    if (req.headers.has('X-Skip-Auth')) {
      const noAuthReq = req.clone({
        headers: req.headers.delete('X-Skip-Auth')
      });
      return next.handle(noAuthReq);
    }

    const token = this.authService.getToken();

    if (req.url.includes('/api/auth/')) {
      return next.handle(req);
    }

    if (!token) {
      return next.handle(req);
    }

    let userId = '';
    let userRole = '';
    try {
      const payloadPart = token.split('.')[1];
      if (payloadPart) {
        const normalized = payloadPart.replace(/-/g, '+').replace(/_/g, '/');
        const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
        const payload = JSON.parse(atob(padded));
        userId = (payload?.userId ?? '').toString();
        userRole = (payload?.role ?? '').toString();
      }
    } catch {
      userId = '';
      userRole = '';
    }

    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
        ...(userId ? { 'X-User-Id': userId } : {}),
        ...(userRole ? { 'X-User-Role': userRole } : {}),
      },
    });

    return next.handle(authReq);
  }
}
