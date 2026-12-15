# The Plaid bridge, and only the bridge. The web app is built separately and served as
# static files (or packaged into the iOS app); nothing in here renders a page.
FROM node:24-alpine

WORKDIR /app

# Installed from the lockfile so the hosted bridge runs the versions that were tested here.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY server ./server

# HOST makes it reachable from outside the container, which is also what makes
# BRIDGE_TOKEN mandatory. DATA_DIR points at the mounted volume, so the linked item
# and its transactions survive a redeploy.
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8080 \
    DATA_DIR=/data

EXPOSE 8080

# Unprivileged: this process holds a token that reads a real statement.
USER node

CMD ["node", "server/index.js"]
