class SupportRepository:
    """Verified-only support directory fixtures.

    The current hackathon prototype intentionally returns an empty list rather
    than inventing organizations or contact details.
    """

    def list_verified_support(self) -> list[dict[str, str]]:
        return []
