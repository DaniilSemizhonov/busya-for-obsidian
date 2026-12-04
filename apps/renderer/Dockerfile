FROM node:24-bookworm-slim
ENV PLAYWRIGHT_BROWSERS_PATH=/opt/playwright
WORKDIR /srv/renderer
COPY package.json package-lock.json ./
RUN npm ci --omit=dev \
    && npx playwright install --with-deps chromium --only-shell \
    && install -d -m 0700 -o node -g node /cache \
    && touch /cache/.volume && chown node:node /cache/.volume
COPY src ./src
COPY themes ./themes
USER node
CMD ["node", "src/server.js"]
