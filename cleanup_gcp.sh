#!/bin/bash

# Configuration - Update these or pass as environment variables
PROJECT_ID=$(gcloud config get-value project)
SERVICE_NAME="literature-game"
REGION="us-central1"
IMAGE_NAME="gcr.io/${PROJECT_ID}/${SERVICE_NAME}"

echo "🧹 Starting cleanup for ${SERVICE_NAME}..."
echo "Project ID: ${PROJECT_ID}"
echo "Region: ${REGION}"
echo ""

# 1. Delete Cloud Run Service
echo "🗑️  Deleting Cloud Run service..."
if gcloud run services describe ${SERVICE_NAME} --region ${REGION} &>/dev/null; then
    gcloud run services delete ${SERVICE_NAME} --region ${REGION} --quiet
    echo "✅ Cloud Run service deleted successfully!"
else
    echo "⚠️  Cloud Run service '${SERVICE_NAME}' not found in region '${REGION}'"
fi

echo ""

# 2. List and Delete GCR Images
echo "🔍 Listing images in GCR..."
if gcloud container images list-tags ${IMAGE_NAME} &>/dev/null; then
    echo "Found images to delete:"
    gcloud container images list-tags ${IMAGE_NAME} --format='table(digest,tags,timestamp)'
    echo ""
    
    read -p "Do you want to delete ALL images for ${IMAGE_NAME}? (yes/no): " confirmation
    
    if [ "$confirmation" = "yes" ]; then
        echo "🗑️  Deleting all images..."
        
        # Get all image digests
        DIGESTS=$(gcloud container images list-tags ${IMAGE_NAME} --format='get(digest)')
        
        # Delete each image by digest
        for digest in $DIGESTS; do
            IMAGE_WITH_DIGEST="${IMAGE_NAME}@${digest}"
            echo "Deleting: ${IMAGE_WITH_DIGEST}"
            gcloud container images delete ${IMAGE_WITH_DIGEST} --quiet --force-delete-tags
        done
        
        echo "✅ All images deleted successfully!"
    else
        echo "⏭️  Skipping image deletion"
    fi
else
    echo "⚠️  No images found for '${IMAGE_NAME}'"
fi

echo ""
echo "🎉 Cleanup process complete!"
