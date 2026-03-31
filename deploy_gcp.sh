#!/bin/bash

# Configuration - Update these or pass as environment variables
PROJECT_ID=$(gcloud config get-value project)
SERVICE_NAME="literature-game"
REGION="us-central1"
IMAGE_TAG="gcr.io/${PROJECT_ID}/${SERVICE_NAME}"

echo "🚀 Preparing to deploy ${SERVICE_NAME} to Google Cloud Run..."
echo "Project ID: ${PROJECT_ID}"
echo "Region: ${REGION}"

# 1. Build the image using Google Cloud Build
echo "📦 Building image via Cloud Build..."
gcloud builds submit --tag ${IMAGE_TAG} .

# 2. Deploy to Cloud Run
echo "🚢 Deploying to Cloud Run..."
gcloud run deploy ${SERVICE_NAME} \
  --image ${IMAGE_TAG} \
  --platform managed \
  --region ${REGION} \
  --allow-unauthenticated \
  --port 8080

echo "✅ Deployment complete!"
gcloud run services describe ${SERVICE_NAME} --region ${REGION} --format='value(status.url)'
