# ClaimSight — GCP Setup Checklist

## Pre-requisites
- [ ] Google Cloud account
- [ ] gcloud CLI installed
- [ ] Gemini API key (from Google AI Studio)

## Step 1: Devpost + Credits
- [ ] Sign up: https://geminiliveagentchallenge.devpost.com
- [ ] Apply for $100 GCP credits: https://forms.gle/rKNPXA1o6XADvQGb7
- [ ] Join a Google Developer Group: https://developers.google.com/community/gdg (bonus +0.2)

## Step 2: GCP Project
- [ ] Create project: `gcloud projects create claimsight-hackathon`
- [ ] Link billing account
- [ ] Run setup: `bash scripts/setup_gcp.sh`

## Step 3: Store Secrets
- [ ] `echo -n "YOUR_API_KEY" | gcloud secrets create gemini-api-key --data-file=-`

## Step 4: Deploy
- [ ] `bash scripts/deploy.sh`
- [ ] Verify: `curl BACKEND_URL/health`

## Step 5: Submit on Devpost
- [ ] Public GitHub repo
- [ ] Demo video (<4 min, YouTube)
- [ ] Architecture diagram
- [ ] Blog post (bonus)
- [ ] GDG profile (bonus)
- [ ] Terraform in repo (bonus)
