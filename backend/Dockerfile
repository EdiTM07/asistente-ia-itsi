# syntax=docker/dockerfile:1

FROM node:24-slim AS base
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

FROM deps AS dev
COPY src ./src
COPY seeds ./seeds
RUN chown -R node:node /app
USER node
EXPOSE 3000
CMD ["node", "--watch", "src/server.js"]

FROM base AS prod-deps
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM base AS prod
ENV NODE_ENV=production
COPY --from=prod-deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
COPY seeds ./seeds
RUN chown -R node:node /app
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]
