#!/usr/bin/env python3
"""
Step 2: Extract all images from DOCX file
Usage: python step2_extract_images.py
"""

import zipfile
import os
import json
from pathlib import Path
from datetime import datetime

def extract_images_from_docx(docx_path, output_dir='extracted_images'):
    """
    Extract all images from a .docx file and generate a manifest
    """
    
    # Check if file exists
    if not os.path.exists(docx_path):
        print(f"❌ Error: File '{docx_path}' not found!")
        print(f"   Please make sure the DOCX file is in the current directory")
        return None
    
    # Create output directory
    Path(output_dir).mkdir(parents=True, exist_ok=True)
    
    print(f"📄 Opening: {docx_path}")
    print(f"📁 Extracting to: {output_dir}/")
    print("-" * 50)
    
    extracted_images = []
    
    try:
        # Open the docx file (it's a zip archive)
        with zipfile.ZipFile(docx_path, 'r') as docx_zip:
            # Find all image files
            image_files = [f for f in docx_zip.namelist() 
                          if f.startswith('word/media/') and 
                          (f.endswith('.png') or f.endswith('.jpeg') or f.endswith('.jpg') or f.endswith('.gif'))]
            
            print(f"🔍 Found {len(image_files)} image(s) in the document\n")
            
            # Extract each image
            for idx, img in enumerate(image_files, 1):
                # Get original filename
                original_name = os.path.basename(img)
                
                # Determine file extension
                file_ext = os.path.splitext(original_name)[1]
                
                # Create a clean filename (remove any problematic characters)
                clean_name = original_name.replace(' ', '_').lower()
                
                # Extract to output directory
                extracted_path = os.path.join(output_dir, clean_name)
                
                with open(extracted_path, 'wb') as f:
                    f.write(docx_zip.read(img))
                
                file_size = os.path.getsize(extracted_path)
                size_kb = file_size / 1024
                
                extracted_images.append({
                    'index': idx,
                    'original_filename': original_name,
                    'saved_filename': clean_name,
                    'file_path': extracted_path,
                    'file_size_bytes': file_size,
                    'file_size_kb': round(size_kb, 2),
                    'extension': file_ext
                })
                
                print(f"✅ [{idx}/{len(image_files)}] Extracted: {original_name} ({size_kb:.1f} KB)")
            
            print("-" * 50)
            print(f"\n✨ Successfully extracted {len(extracted_images)} images!")
            
            # Create manifest file
            manifest = {
                'extraction_date': datetime.now().isoformat(),
                'source_file': docx_path,
                'total_images': len(extracted_images),
                'output_directory': output_dir,
                'images': extracted_images
            }
            
            manifest_path = os.path.join(output_dir, 'image_manifest.json')
            with open(manifest_path, 'w', encoding='utf-8') as f:
                json.dump(manifest, f, indent=2)
            
            print(f"📋 Manifest saved: {manifest_path}")
            
            return extracted_images
            
    except Exception as e:
        print(f"❌ Error extracting images: {str(e)}")
        return None

def main():
    # Look for DOCX file in current directory
    docx_files = list(Path('.').glob('*.docx'))
    
    if not docx_files:
        print("❌ No .docx files found in current directory!")
        print("\n💡 Tip: Place your 'LEARNER Hub.docx22.docx' file in this folder and run again.")
        return
    
    # Use the first found DOCX file
    docx_path = docx_files[0]
    
    print("=" * 50)
    print("📸 IMAGE EXTRACTION TOOL")
    print("=" * 50)
    print()
    
    # Extract images
    images = extract_images_from_docx(str(docx_path))
    
    if images:
        print("\n" + "=" * 50)
        print("✅ STEP 2 COMPLETE!")
        print("=" * 50)
        print("\nNext steps:")
        print("1. Check the 'extracted_images' folder for your images")
        print("2. Run Step 3 to organize images into folders")
    else:
        print("\n❌ Extraction failed. Please check the file and try again.")

if __name__ == "__main__":
    main()