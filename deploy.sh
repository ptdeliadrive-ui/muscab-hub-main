#!/bin/bash

# Deployment Script untuk Muscab Hub
# Usage: ./deploy.sh [platform]
# Platforms: vercel, netlify, aws

PLATFORM=${1:-vercel}

echo "🚀 Deploying Muscab Hub to $PLATFORM..."

# Build the application
echo "📦 Building application..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Build failed!"
    exit 1
fi

case $PLATFORM in
    "vercel")
        echo "🌐 Deploying to Vercel..."
        if command -v vercel &> /dev/null; then
            vercel --prod
        else
            echo "❌ Vercel CLI not found. Install with: npm i -g vercel"
            exit 1
        fi
        ;;

    "netlify")
        echo "🌐 Deploying to Netlify..."
        if command -v netlify &> /dev/null; then
            netlify deploy --prod --dir=dist
        else
            echo "❌ Netlify CLI not found. Install with: npm i -g netlify-cli"
            exit 1
        fi
        ;;

    "aws")
        echo "☁️ Deploying to AWS S3 + CloudFront..."
        BUCKET_NAME="muscab-hub"
        DISTRIBUTION_ID="YOUR_DISTRIBUTION_ID"  # Ganti dengan ID CloudFront Anda

        # Upload to S3
        aws s3 sync dist/ s3://$BUCKET_NAME --delete

        # Invalidate CloudFront cache
        aws cloudfront create-invalidation --distribution-id $DISTRIBUTION_ID --paths "/*"

        echo "✅ Deployed to https://$BUCKET_NAME.s3.amazonaws.com"
        ;;

    *)
        echo "❌ Unknown platform: $PLATFORM"
        echo "Available platforms: vercel, netlify, aws"
        exit 1
        ;;
esac

echo "🎉 Deployment completed successfully!"