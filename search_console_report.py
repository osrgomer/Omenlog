"""Print Search Console performance data for OmenLog."""

import argparse
import json
from datetime import date, timedelta
from pathlib import Path

from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build


SCOPES = ["https://www.googleapis.com/auth/webmasters.readonly"]
DEFAULT_SITE = "https://omenlog.vercel.app/"
EXPECTED_PROJECT_ID = "omenlog-2111c"


def load_credentials(client_file: Path, token_file: Path):
    credentials = None
    if token_file.exists():
        from google.oauth2.credentials import Credentials

        credentials = Credentials.from_authorized_user_file(token_file, SCOPES)

    if not credentials or not credentials.valid:
        if credentials and credentials.expired and credentials.refresh_token:
            from google.auth.transport.requests import Request

            credentials.refresh(Request())
        else:
            flow = InstalledAppFlow.from_client_secrets_file(client_file, SCOPES)
            credentials = flow.run_local_server(port=0)
        token_file.write_text(credentials.to_json(), encoding="utf-8")

    return credentials


def validate_client_project(client_file: Path):
    client_config = json.loads(client_file.read_text(encoding="utf-8"))
    client = client_config.get("installed") or client_config.get("web")
    if not client or client.get("project_id") != EXPECTED_PROJECT_ID:
        project_id = client.get("project_id", "unknown") if client else "unknown"
        raise ValueError(
            f"{client_file} belongs to Google Cloud project {project_id!r}, "
            f"not {EXPECTED_PROJECT_ID!r}. Download a new Desktop OAuth client "
            "from the OmenLog Google Cloud project."
        )


def fetch_report(service, site: str, start_date: str, end_date: str, row_limit: int):
    response = (
        service.searchanalytics()
        .query(
            siteUrl=site,
            body={
                "startDate": start_date,
                "endDate": end_date,
                "dimensions": ["query"],
                "rowLimit": row_limit,
                "startRow": 0,
            },
        )
        .execute()
    )
    return response.get("rows", [])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--site", default=DEFAULT_SITE)
    parser.add_argument("--days", type=int, default=28)
    parser.add_argument("--limit", type=int, default=25)
    parser.add_argument("--client", type=Path, default=Path("search-console-oauth-client.json"))
    parser.add_argument("--token", type=Path, default=Path(".search-console-token.json"))
    args = parser.parse_args()

    if args.days < 1:
        parser.error("--days must be at least 1")
    if args.limit < 1:
        parser.error("--limit must be at least 1")
    if not args.client.exists():
        parser.error(
            f"Missing {args.client}. Download an OAuth desktop-app client JSON "
            "from Google Cloud Console and place it in the project directory."
        )
    try:
        validate_client_project(args.client)
    except ValueError as error:
        parser.error(str(error))

    end = date.today() - timedelta(days=2)
    start = end - timedelta(days=args.days - 1)
    credentials = load_credentials(args.client, args.token)
    service = build("searchconsole", "v1", credentials=credentials)
    rows = fetch_report(service, args.site, start.isoformat(), end.isoformat(), args.limit)

    print(f"Site: {args.site}")
    print(f"Period: {start.isoformat()} through {end.isoformat()}")
    print("Query | Clicks | Impressions | CTR | Position")
    for row in rows:
        keys = row.get("keys", ["(unknown)"])
        print(
            f"{keys[0]} | {row.get('clicks', 0):.0f} | "
            f"{row.get('impressions', 0):.0f} | "
            f"{row.get('ctr', 0) * 100:.2f}% | "
            f"{row.get('position', 0):.1f}"
        )

    if not rows:
        print("No Search Console data is available for this period yet.")


if __name__ == "__main__":
    main()
