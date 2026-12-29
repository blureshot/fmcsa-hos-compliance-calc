FROM node:20-alpine
LABEL org.opencontainers.image.source="https://github.com/blureshot/fmcsa-hos-compliance-calc" \
      org.opencontainers.image.description="FMCSA Hours of Service calculator for property-carrying drivers (11h, 14h, 30-minute break, 60/7 and 70/8, 34h restart). Offline CLI." \
      org.opencontainers.image.licenses="MIT"
WORKDIR /app
COPY package.json LICENSE ./
COPY src ./src
COPY bin ./bin
USER node
ENTRYPOINT ["node", "/app/bin/hos-calc.js"]
CMD ["--help"]
