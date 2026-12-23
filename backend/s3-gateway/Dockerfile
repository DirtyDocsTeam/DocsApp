# Build stage
FROM golang:1.26.1-alpine AS builder
WORKDIR /app
COPY . .
RUN go build -o s3-gateway .

# Run stage
FROM alpine:3.23
WORKDIR /app
COPY --from=builder /app/s3-gateway .
EXPOSE 8080
USER 65534
CMD ["./s3-gateway"]
