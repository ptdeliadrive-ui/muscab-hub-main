# AWS CloudFront Distribution Configuration
# Salin ke AWS Console atau gunakan AWS CLI

# 1. Buat S3 Bucket:
# aws s3 mb s3://muscab-hub --region ap-southeast-1

# 2. Upload build files:
# aws s3 sync dist/ s3://muscab-hub --delete

# 3. Buat CloudFront Distribution dengan:
# - Origin Domain: muscabh-hub.s3.amazonaws.com
# - Price Class: Use All Edge Locations (untuk global coverage)
# - Default Root Object: index.html
# - Error Pages: 404 -> /index.html (untuk SPA routing)

# 4. Invalidate cache setelah deploy:
# aws cloudfront create-invalidation --distribution-id YOUR_DISTRIBUTION_ID --paths "/*"