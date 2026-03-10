#!/bin/bash
# Deploy ClaimSight to Cloud Run

PROJECT_ID="claimsight-hackathon"
REGION="us-central1"
AR_REPO="us-central1-docker.pkg.dev/${PROJECT_ID}/claimsight"

echo "Building and deploying ClaimSight..."

# Build backend
echo "Building backend..."
cd backend
gcloud builds submit --tag ${AR_REPO}/backend:latest

# Deploy backend to Cloud Run
echo "Deploying backend..."
gcloud run deploy claimsight-api \
  --image ${AR_REPO}/backend:latest \
  --region $REGION \
  --platform managed \
  --allow-unauthenticated \
  --memory 2Gi \
  --cpu 2 \
  --min-instances 0 \
  --max-instances 3 \
  --set-env-vars "GOOGLE_API_KEY=$(gcloud secrets versions access latest --secret=gemini-api-key)" \
  --set-env-vars "APP_ENV=production"

# Get URL
BACKEND_URL=$(gcloud run services describe claimsight-api --region=$REGION --format='value(status.url)')
echo ""
echo "Backend deployed: $BACKEND_URL"
echo "Health check: curl $BACKEND_URL/health"
