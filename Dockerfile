FROM node:20-bookworm-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
COPY client/package.json client/
COPY server/package.json server/

RUN npm ci

COPY client client
COPY server server

RUN npm run build

FROM node:20-bookworm-slim

WORKDIR /app

RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*

COPY package.json package-lock.json ./
COPY server/package.json server/

RUN npm ci --omit=dev -w server

COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/client/dist ./client/dist

ENV NODE_ENV=production
ENV TRUST_PROXY=1
ENV DATA_DIR=/data
ENV UPLOADS_DIR=/data/uploads

RUN mkdir -p /data/uploads

VOLUME /data

EXPOSE 3001

WORKDIR /app/server

CMD ["node", "dist/index.js"]
