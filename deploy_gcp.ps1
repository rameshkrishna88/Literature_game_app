# Add gcloud to PATH for this session
$GCLOUD_BIN = "C:\Users\ahana\AppData\Local\Google\Cloud SDK\google-cloud-sdk\bin"
if (-not ($env:PATH -like "*$GCLOUD_BIN*")) {
    $env:PATH = "$GCLOUD_BIN;$env:PATH"
}

# Configuration - Update these or pass as environment variables
$PROJECT_ID = gcloud config get-value project
$SERVICE_NAME = "literature-game"
$REGION = "us-central1"
$IMAGE_TAG = "gcr.io/$PROJECT_ID/$SERVICE_NAME"

Write-Host "Preparing to deploy $SERVICE_NAME to Google Cloud Run..." -ForegroundColor Cyan
Write-Host "Project ID: $PROJECT_ID"
Write-Host "Region: $REGION"

# 1. Build the image using Google Cloud Build
Write-Host "Building image via Cloud Build..." -ForegroundColor Yellow
gcloud builds submit --tag $IMAGE_TAG .

# 2. Deploy to Cloud Run
Write-Host "Deploying to Cloud Run..." -ForegroundColor Green
gcloud run deploy $SERVICE_NAME `
    --image $IMAGE_TAG `
    --platform managed `
    --region $REGION `
    --allow-unauthenticated `
    --port 8080 `
    --session-affinity `
    --timeout=3600 `
    --min-instances=1

Write-Host "Deployment complete!" -ForegroundColor Green
gcloud run services describe $SERVICE_NAME --region $REGION --format='value(status.url)'
