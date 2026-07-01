# backend/detections/jwt_middleware.py
from urllib.parse import parse_qs
from channels.middleware import BaseMiddleware
from channels.db import database_sync_to_async
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.tokens import UntypedToken
from rest_framework_simplejwt.authentication import JWTAuthentication
from django.db import close_old_connections

@database_sync_to_async
def _get_user_from_validated_token(validated):
    jwt_auth = JWTAuthentication()
    return jwt_auth.get_user(validated)  # ORM access (sync)

class JWTAuthMiddleware(BaseMiddleware):
    async def __call__(self, scope, receive, send):
        debug_prefix = "[ws-auth]"
        try:
            headers = dict(scope.get("headers", []))
            token: str | None = None

            # Authorization header
            auth_header = headers.get(b"authorization", b"").decode()
            if auth_header.lower().startswith("bearer "):
                token = auth_header.split(" ", 1)[1].strip() or None

            # Query param fallback
            if not token:
                raw_qs = (scope.get("query_string", b"") or b"").decode()
                qs = parse_qs(raw_qs)
                token = qs.get("token", [None])[0]  # string or None

            print(debug_prefix, "token_present=", bool(token), flush=True)

            user = AnonymousUser()
            if token:
                try:
                    # Validate structure/signature/expiry (pure-Python, OK in async)
                    UntypedToken(token)
                    jwt_auth = JWTAuthentication()
                    validated = jwt_auth.get_validated_token(token)
                    # Fetch user via ORM in a thread-safe way
                    user = await _get_user_from_validated_token(validated)
                    print(debug_prefix, "OK user_id=", getattr(user, "id", None), flush=True)
                except Exception as e:
                    user = AnonymousUser()
                    print(debug_prefix, "INVALID_TOKEN:", repr(e), flush=True)
            else:
                print(debug_prefix, "NO_TOKEN", flush=True)

            scope["user"] = user
            close_old_connections()
        except Exception as e:
            print(debug_prefix, "FATAL:", repr(e), flush=True)
            scope["user"] = AnonymousUser()

        return await super().__call__(scope, receive, send)
