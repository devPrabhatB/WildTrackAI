from urllib.parse import parse_qs
from channels.middleware import BaseMiddleware
from django.contrib.auth.models import AnonymousUser
from rest_framework_simplejwt.tokens import UntypedToken
from rest_framework_simplejwt.authentication import JWTAuthentication
from django.db import close_old_connections

class JWTAuthMiddleware(BaseMiddleware):
    """
    Debug-friendly JWT auth for WebSockets.
    Accepts:
      - Authorization: Bearer <token>
      - ?token=<token> in query string
    Sets scope["user"] to an authenticated user or AnonymousUser.
    """

    async def __call__(self, scope, receive, send):
        debug_prefix = "[ws-auth]"
        try:
            headers = dict(scope.get("headers", []))
            token: str | None = None

            # 1) Authorization header
            auth_header = headers.get(b"authorization", b"").decode()
            if auth_header.lower().startswith("bearer "):
                token = auth_header.split(" ", 1)[1].strip() or None

            # 2) Query parameter (?token=...)
            if not token:
                raw_qs = (scope.get("query_string", b"") or b"").decode()
                qs = parse_qs(raw_qs)
                token_candidate = qs.get("token", [None])[0]
                if isinstance(token_candidate, str):
                    token = token_candidate

            print(debug_prefix, "token_present=", bool(token), flush=True)

            user = AnonymousUser()
            if token:
                try:
                    # Validate signature/expiry/structure
                    UntypedToken(token)
                    jwt_auth = JWTAuthentication()
                    validated = jwt_auth.get_validated_token(token)
                    user = jwt_auth.get_user(validated)
                    print(debug_prefix, "OK user_id=", getattr(user, "id", None), flush=True)
                except Exception as e:
                    # Common reasons: expired token, invalid signature, wrong signing key
                    user = AnonymousUser()
                    print(debug_prefix, "INVALID_TOKEN:", repr(e), flush=True)
            else:
                print(debug_prefix, "NO_TOKEN", flush=True)

            scope["user"] = user
            close_old_connections()
        except Exception as e:
            # Last-resort guard: never break the ASGI stack due to debug code
            print(debug_prefix, "FATAL:", repr(e), flush=True)
            scope["user"] = AnonymousUser()

        # Continue down the stack (e.g., URLRouter -> Consumer)
        return await super().__call__(scope, receive, send)
