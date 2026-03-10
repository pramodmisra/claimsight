"""Seed demo policyholder data into Firestore."""
from google.cloud import firestore

db = firestore.Client()

policyholders = [
    {
        "name": "John Smith",
        "policy_number": "HO-2024-78901",
        "type": "homeowners",
        "coverage": "$350,000",
        "deductible": "$1,000",
        "deductible_amount": 1000.0,
        "email": "john.smith@example.com",
        "address": "1234 Oak Lane, Atlanta, GA 30301",
    },
    {
        "name": "Sarah Johnson",
        "policy_number": "AU-2024-45678",
        "type": "auto",
        "coverage": "$100,000",
        "deductible": "$500",
        "deductible_amount": 500.0,
        "email": "sarah.j@example.com",
        "vehicle": "2023 Toyota Camry, Silver",
    },
    {
        "name": "Mike Davis",
        "policy_number": "GL-2024-11223",
        "type": "general_liability",
        "coverage": "$1,000,000",
        "deductible": "$2,500",
        "deductible_amount": 2500.0,
        "email": "mike.davis@example.com",
        "business": "Davis Construction LLC",
    },
]

print("Seeding policyholders...")
for p in policyholders:
    db.collection("policyholders").document(p["policy_number"]).set(p)
    print(f"  Added: {p['name']} ({p['policy_number']})")

print("Done!")
