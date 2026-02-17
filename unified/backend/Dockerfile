FROM node:18-alpine
WORKDIR /app
COPY package*.json tsconfig*.json ./
RUN npm install
RUN npm install typescript
RUN npx tsc --init
COPY . .
RUN npx prisma generate
RUN npx tsc -b .
EXPOSE 3000
CMD ["node", "dist/main.js"]