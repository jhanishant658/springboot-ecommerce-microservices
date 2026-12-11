# it will load the token from frontend for entire communication 
from contextvars import ContextVar

# Shared temporary storage for each request
token_storage: ContextVar[str] = ContextVar("token_storage", default="")

