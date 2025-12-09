FROM node:22-alpine

WORKDIR /

COPY package*.json ./
COPY src ./src
COPY tsconfig.json ./

RUN npm ci

RUN npm run build

COPY . .

EXPOSE 3000

CMD ["node", "dist/index.js"]