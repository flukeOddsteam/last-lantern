# syntax=docker/dockerfile:1
FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
COPY server/package.json server/package.json
COPY shared/package.json shared/package.json
RUN --mount=type=secret,id=npm_ca \
    if [ -r /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi && npm ci
COPY server/ server/
COPY shared/ shared/
WORKDIR /app/server
EXPOSE 2567
CMD ["sh", "-c", "npm run db:setup && exec ../node_modules/.bin/tsx src/index.ts"]
