FROM node:24-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm run build:server
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production DATABASE=/data/ladder.db
COPY package*.json ./
COPY --from=build /app/dist dist
COPY --from=build /app/dist-server dist-server
RUN mkdir /data && chown node /data
USER node
EXPOSE 8787
CMD ["node", "dist-server/main.js"]
