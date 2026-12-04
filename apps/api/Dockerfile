FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1
WORKDIR /srv/publisher
RUN groupadd -g 10001 publisher && useradd -u 10001 -g publisher -M publisher \
    && install -d -m 0700 -o publisher -g publisher /data /session \
    && touch /data/.volume /session/.volume \
    && chown publisher:publisher /data/.volume /session/.volume
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app ./app
COPY alembic.ini .
COPY migrations ./migrations
USER publisher
