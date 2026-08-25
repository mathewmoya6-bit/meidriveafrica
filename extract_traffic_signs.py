import os
import zipfile
from supabase import create_client

SUPABASE_URL = 'https://qpqkmmkrzxlhcpccefjn.supabase.co'
# Service Role Key (bypasses RLS)
SUPABASE_SERVICE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFwcWttbWtyenhsaGNwY2NlZmpuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTUyNTQ3MiwiZXhwIjoyMDk1MTAxNDcyfQ.c1qNuU4vED70D6sydnn5BA7rSTS8DQZx5RjyHa8vVqs'

supabase = create_client(SUPABASE_URL, SUPABASE_SERVICE_KEY)

def extract_and_upload_traffic_signs(docx_path):
    """Extract images from DOCX and upload to Supabase"""
    
    # Create output folder
    output_folder = "traffic_signs"
    if not os.path.exists(output_folder):
        os.makedirs(output_folder)
    
    print("📤 Extracting images from DOCX...")
    
    # Extract images from DOCX (which is a ZIP file)
    with zipfile.ZipFile(docx_path, 'r') as zip_ref:
        image_count = 0
        for file_info in zip_ref.filelist:
            if file_info.filename.startswith('word/media/') and file_info.filename.endswith(('.png', '.jpg', '.jpeg', '.gif')):
                image_data = zip_ref.read(file_info.filename)
                filename = os.path.basename(file_info.filename)
                
                # Save locally
                local_path = os.path.join(output_folder, filename)
                with open(local_path, 'wb') as f:
                    f.write(image_data)
                
                print(f"  Extracted: {filename}")
                image_count += 1
                
                # Upload to Supabase Storage
                try:
                    with open(local_path, 'rb') as f:
                        supabase.storage.from_('traffic-signs').upload(filename, f, {'content-type': 'image/png'})
                    
                    public_url = f"{SUPABASE_URL}/storage/v1/object/public/traffic-signs/{filename}"
                    
                    # Insert into traffic_signs table
                    supabase.table('traffic_signs').insert({
                        'category': 'general',
                        'name': f'Traffic Sign {image_count}',
                        'description': 'From official NTSA driver training material',
                        'image_url': public_url
                    }).execute()
                    
                    print(f"  ✅ Uploaded to Supabase: {filename}")
                except Exception as e:
                    print(f"  ⚠️ Storage error for {filename}: {e}")
    
    print(f"\n✅ Extracted and uploaded {image_count} images!")
    print(f"📁 Images saved locally in '{output_folder}' folder")

# Run the script
if __name__ == "__main__":
    DOCX_PATH = "LEARNER Hub.docx"
    
    if not os.path.exists(DOCX_PATH):
        print(f"❌ File not found: {DOCX_PATH}")
        print("Make sure LEARNER Hub.docx is in the same folder")
    else:
        extract_and_upload_traffic_signs(DOCX_PATH)