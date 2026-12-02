"""Admin account management.

    python -m app.cli create-admin <username>          # prompts for password
    python -m app.cli reset-password <username>         # prompts for password
"""

import getpass
import sys

from app.core.errors import AppError
from app.db.session import SessionLocal
from app.services.auth_service import AuthService


def main(argv: list[str]) -> int:
    if len(argv) != 2 or argv[0] not in ("create-admin", "reset-password"):
        print(__doc__)
        return 2
    command, username = argv
    password = getpass.getpass("Password (10–72 chars): ")
    if password != getpass.getpass("Repeat password: "):
        print("Passwords do not match")
        return 1
    with SessionLocal() as db:
        try:
            result = AuthService(db).ensure_admin(username, password, reset=command == "reset-password")
        except AppError as exc:
            print(exc.message)
            return 1
    print({"created": "Admin created.", "reset": "Password reset.", "exists": "User already exists; use reset-password."}[result])
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
