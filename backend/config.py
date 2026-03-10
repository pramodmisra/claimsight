import os
from dotenv import load_dotenv

load_dotenv()

GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY", "")
GOOGLE_CLOUD_PROJECT = os.getenv("GOOGLE_CLOUD_PROJECT", "claimsight-hackathon")
APP_ENV = os.getenv("APP_ENV", "development")

# Models
LIVE_MODEL = "gemini-2.5-flash"
IMAGE_GEN_MODEL = "gemini-3.1-flash-image-preview"

# Agent voices
TRIAGE_VOICE = "Aoede"
PROPERTY_VOICE = "Charon"
AUTO_VOICE = "Fenrir"
LIABILITY_VOICE = "Kore"
