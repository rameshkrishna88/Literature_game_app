# Add gcloud to PATH for this session
$GCLOUD_BIN = "C:\Users\ahana\AppData\Local\Google\Cloud SDK\google-cloud-sdk\bin"
if (-not ($env:PATH -like "*$GCLOUD_BIN*")) {
    $env:PATH = "$GCLOUD_BIN;$env:PATH"
}

# Configuration - Update these or pass as environment variables
$PROJECT_ID = gcloud config get-value project
$SERVICE_NAME = "literature-game"
$REGION = "us-central1"
$IMAGE_NAME = "gcr.io/$PROJECT_ID/$SERVICE_NAME"

Write-Host "[CLEANUP] Starting cleanup for $SERVICE_NAME..." -ForegroundColor Cyan
Write-Host "Project ID: $PROJECT_ID" -ForegroundColor White
Write-Host "Region: $REGION" -ForegroundColor White
Write-Host ""

# 1. Delete Cloud Run Service
Write-Host "[DELETE] Deleting Cloud Run service..." -ForegroundColor Yellow
try {
    $serviceExists = gcloud run services describe $SERVICE_NAME --region $REGION --format='value(metadata.name)' 2>$null
    if ($serviceExists) {
        gcloud run services delete $SERVICE_NAME --region $REGION --quiet
        Write-Host "[SUCCESS] Cloud Run service deleted successfully!" -ForegroundColor Green
    }
    else {
        Write-Host "[WARNING] Cloud Run service '$SERVICE_NAME' not found in region '$REGION'" -ForegroundColor Yellow
    }
}
catch {
    Write-Host "[ERROR] Error checking/deleting Cloud Run service: $_" -ForegroundColor Red
}

Write-Host ""

# 2. List and Delete GCR Images
Write-Host "[SEARCH] Listing images in GCR..." -ForegroundColor Yellow
try {
    $images = gcloud container images list-tags $IMAGE_NAME --format='get(digest)' 2>$null
    
    if ($images) {
        Write-Host "Found images to delete:" -ForegroundColor White
        gcloud container images list-tags $IMAGE_NAME --format='table(digest,tags,timestamp)'
        Write-Host ""
        
        $confirmation = Read-Host "Do you want to delete ALL images for $IMAGE_NAME? (yes/no)"
        
        if ($confirmation -eq "yes") {
            Write-Host "[DELETE] Deleting all images..." -ForegroundColor Yellow
            
            # Delete all tagged images
            foreach ($digest in $images) {
                $imageWithDigest = "$IMAGE_NAME@$digest"
                Write-Host "Deleting: $imageWithDigest" -ForegroundColor Gray
                gcloud container images delete $imageWithDigest --quiet --force-delete-tags
            }
            
            Write-Host "[SUCCESS] All images deleted successfully!" -ForegroundColor Green
        }
        else {
            Write-Host "[SKIP] Skipping image deletion" -ForegroundColor Yellow
        }
    }
    else {
        Write-Host "[WARNING] No images found for '$IMAGE_NAME'" -ForegroundColor Yellow
    }
}
catch {
    Write-Host "[ERROR] Error listing/deleting images: $_" -ForegroundColor Red
}

Write-Host ""
Write-Host "[COMPLETE] Cleanup process complete!" -ForegroundColor Green
