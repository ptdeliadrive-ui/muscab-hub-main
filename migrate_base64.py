import base64
from supabase import create_client, Client
import mimetypes

url = "https://wagprotlrqkoevphymnq.supabase.co"
key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndhZ3Byb3RscnFrb2V2cGh5bW5xIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NTIwMDMxNSwiZXhwIjoyMDkwNzc2MzE1fQ.tL9FLhJiG1iWD77jH2S0D0AiyMmPXE94pRwP4hAE4_c"

supabase: Client = create_client(url, key)

# Fetch rows with file_data not null
result = supabase.table('materials').select('*').neq('file_data', None).execute()

rows = result.data
print(f"Found {len(rows)} rows with base64 data to migrate.")

for row in rows:
    file_data = row['file_data']
    if not file_data.startswith('data:'):
        print(f"Skipping row {row['id']}: invalid base64 format")
        continue

    # Parse data URL
    header, encoded = file_data.split(',', 1)
    mime_type = header.split(':')[1].split(';')[0]

    # Decode base64
    try:
        file_bytes = base64.b64decode(encoded)
    except Exception as e:
        print(f"Error decoding base64 for row {row['id']}: {e}")
        continue

    # Determine extension
    extension = mimetypes.guess_extension(mime_type) or '.bin'
    if extension == '.jpe':
        extension = '.jpg'

    # Generate path
    safe_title = row['title'].lower().replace(' ', '-').replace('/', '-')
    path = f"materials/{row['id']}-{safe_title}{extension}"

    # Upload to storage
    try:
        upload_result = supabase.storage.from_('materials').upload(path, file_bytes, {
            'content-type': mime_type,
            'cache-control': '3600'
        })
        print(f"Upload result for {row['id']}: {upload_result}")
        # Assume success if no exception
    except Exception as e:
        if '409' in str(e) and 'Duplicate' in str(e):
            print(f"File already exists for row {row['id']}, proceeding with update.")
        else:
            print(f"Upload error for row {row['id']}: {e}")
            continue

    # Get public URL
    public_url_result = supabase.storage.from_('materials').get_public_url(path)
    public_url = public_url_result

    # Update row
    update_result = supabase.table('materials').update({
        'file_url': public_url,
        'file_data': None
    }).eq('id', row['id']).execute()

    if update_result.data:
        print(f"Successfully migrated row {row['id']}: {public_url}")
    else:
        print(f"Update failed for row {row['id']}")

print("Migration completed.")