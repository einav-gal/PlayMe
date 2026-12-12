FROM node:24-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev --ignore-scripts --no-audit --no-fund
COPY mail.mjs server.mjs store.mjs engine.mjs game.mjs settings.mjs ./
COPY public/ ./public/
COPY server-data/ ./server-data/
RUN mkdir /app/data && chown -R node:node /app/data
USER node
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 DATABASE_PATH=/app/data/friction.sqlite
EXPOSE 3000
CMD ["node","server.mjs"]
