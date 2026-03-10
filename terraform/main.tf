terraform {
  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 5.0"
    }
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}

# Firestore
resource "google_firestore_database" "claims_db" {
  name        = "(default)"
  location_id = var.region
  type        = "FIRESTORE_NATIVE"
}

# Cloud Storage
resource "google_storage_bucket" "claims_media" {
  name     = "${var.project_id}-claims-media"
  location = "US"
  uniform_bucket_level_access = true
}

# Artifact Registry
resource "google_artifact_registry_repository" "claimsight" {
  location      = var.region
  repository_id = "claimsight"
  format        = "DOCKER"
}

# Backend Cloud Run Service
resource "google_cloud_run_v2_service" "backend" {
  name     = "claimsight-api"
  location = var.region

  template {
    containers {
      image = "${var.region}-docker.pkg.dev/${var.project_id}/claimsight/backend:latest"

      resources {
        limits = {
          memory = "2Gi"
          cpu    = "2"
        }
      }

      env {
        name  = "APP_ENV"
        value = "production"
      }

      env {
        name = "GOOGLE_API_KEY"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.gemini_api_key.secret_id
            version = "latest"
          }
        }
      }
    }

    scaling {
      min_instance_count = 0
      max_instance_count = 3
    }
  }
}

# Allow unauthenticated access
resource "google_cloud_run_v2_service_iam_member" "public" {
  name     = google_cloud_run_v2_service.backend.name
  location = var.region
  role     = "roles/run.invoker"
  member   = "allUsers"
}

# Secret for API key
resource "google_secret_manager_secret" "gemini_api_key" {
  secret_id = "gemini-api-key"

  replication {
    auto {}
  }
}

output "backend_url" {
  value = google_cloud_run_v2_service.backend.uri
}
