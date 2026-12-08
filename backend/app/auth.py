import os

from clerk_backend_api import Clerk
from dotenv import load_dotenv
from fastapi import HTTPException, Request

# The SDK moved this class between releases. Try both known locations.
try:
    from clerk_backend_api.security.types import AuthenticateRequestOptions
    
except ModuleNotFoundError:
    from clerk_backend_api.jwks_helpers import AuthenticateRequestOptions

load_dotenv()

CLERK_SECRET_KEY = os.getenv("CLERK_SECRET_KEY")
CLERK_JWT_KEY = os.getenv("CLERK_JWT_KEY")

if not CLERK_SECRET_KEY:
    raise RuntimeError("CLERK_SECRET_KEY is not set. Check your .env file.")

clerk = Clerk(bearer_auth=CLERK_SECRET_KEY)

# Which frontends are allowed to present tokens to this backend.
AUTHORIZED_PARTIES = [
    o.strip()
    for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
    if o.strip()
]


def get_current_user(request: Request) -> str:
    """Verify the Clerk session token and return the Clerk user ID.

    Used as a FastAPI dependency, so any route that declares it is
    automatically protected.
    """
    state = clerk.authenticate_request(
        request,
        AuthenticateRequestOptions(
            authorized_parties=AUTHORIZED_PARTIES,
            jwt_key=CLERK_JWT_KEY,
        ),
    )

    if not state.is_signed_in:
        raise HTTPException(status_code=401, detail=str(state.reason))

    user_id = state.payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Token has no subject claim.")

    return user_id