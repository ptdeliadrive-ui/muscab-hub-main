# Load Testing Script
# Menggunakan Artillery.js untuk simulasi 1000 concurrent users

# Install Artillery globally
npm install -g artillery

# Buat file konfigurasi test
echo '{
  "config": {
    "target": "https://your-app-url.vercel.app",
    "phases": [
      {"duration": 60, "arrivalRate": 10},  // Ramp up
      {"duration": 300, "arrivalRate": 20}, // Sustained load
      {"duration": 60, "arrivalRate": 0}    // Cool down
    ],
    "defaults": {
      "headers": {
        "User-Agent": "Artillery Load Test"
      }
    }
  },
  "scenarios": [
    {
      "name": "Browse and vote",
      "weight": 70,
      "flow": [
        {"get": {"url": "/"}},
        {"think": 2},
        {"get": {"url": "/vote"}},
        {"think": 3},
        {"post": {
          "url": "/api/vote",
          "json": {"candidateId": "1", "vote": 1}
        }}
      ]
    },
    {
      "name": "View materials",
      "weight": 30,
      "flow": [
        {"get": {"url": "/"}},
        {"think": 1},
        {"get": {"url": "/materials"}},
        {"think": 2}
      ]
    }
  ]
}' > load-test.yml

# Jalankan test
artillery run load-test.yml

# Generate report
artillery report report.json