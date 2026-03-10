#!/bin/bash
# ClaimSight GCP Setup Script
# Run this after creating your GCP project

PROJECT_ID="claimsight-hackathon"

echo "Setting up GCP project: $PROJECT_ID"

# Set project
gcloud config set project $PROJECT_ID

# Enable required APIs
gcloud services enable \
  run.googleapis.com \
  aiplatform.googleapis.com \
  firestore.googleapis.com \
  storage.googleapis.com \
  cloudbuild.googleapis.com \
  secretmanager.googleapis.com \
  artifactregistry.googleapis.com

# Create Firestore database
gcloud firestore databases create --location=us-central1 2>/dev/null || echo "Firestore already exists"

# Create Cloud Storage bucket for claim media
gsutil mb -l us-central1 gs://${PROJECT_ID}-claims-media 2>/dev/null || echo "Bucket already exists"

# Create Artifact Registry for Docker images
gcloud artifacts repositories create claimsight \
  --repository-format=docker \
  --location=us-central1 \
  --description="ClaimSight Docker images" 2>/dev/null || echo "AR repo already exists"

echo ""
echo "Setup complete! Next steps:"
echo "1. Store API key: gcloud secrets create gemini-api-key --data-file=<key-file>"
echo "2. Deploy backend: see scripts/deploy.sh"
