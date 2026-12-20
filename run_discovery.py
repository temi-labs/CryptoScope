from datetime import datetime

from app import create_app


app = create_app()


def run_coin_discovery():
    with app.app_context():
        from app.services.discovery import sync_coin_discoveries

        try:
            new_count = sync_coin_discoveries()

            print(
                f"Coin discovery completed. New coins found: {new_count}",
                flush=True
            )

            app.logger.info(
                "Coin discovery completed. New coins found: %s. Time: %s",
                new_count,
                datetime.now().astimezone().isoformat(timespec="seconds")
            )

        except Exception:
            app.logger.exception("Coin discovery sync failed.")
            raise


if __name__ == "__main__":
    run_coin_discovery()
    