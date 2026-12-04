"""Replace local build contexts with the exact images published by CI."""

import re
import sys
from pathlib import Path

import yaml


IMAGE = re.compile(r"ghcr\.io/[a-z0-9_.-]+/[a-z0-9_.-]+@sha256:[0-9a-f]{64}")


def main():
    source, destination, api_image, renderer_image = sys.argv[1:]
    if not all(IMAGE.fullmatch(image) for image in (api_image, renderer_image)):
        raise ValueError("Ожидаются адреса образов GHCR с SHA-256.")

    compose = yaml.safe_load(Path(source).read_text(encoding="utf-8"))
    compose.pop("x-publisher", None)
    compose.pop("x-server-env", None)
    for service, image in (("api", api_image), ("worker", api_image), ("renderer", renderer_image)):
        config = compose["services"][service]
        config.pop("build")
        config["image"] = image
    output = yaml.safe_dump(compose, sort_keys=False, allow_unicode=True)
    Path(destination).write_text(output, encoding="utf-8")


if __name__ == "__main__":
    main()
