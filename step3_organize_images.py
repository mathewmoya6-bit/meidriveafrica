#!/usr/bin/env python3
"""
Step 3: Organize extracted images into categorized folders
Usage: python step3_organize_images.py
"""

import os
import shutil
import json
from pathlib import Path
from datetime import datetime

def organize_images(extracted_dir='extracted_images', output_dir='assets/images'):
    """
    Organize images into categorized subfolders based on naming patterns
    """
    
    # Check if extracted directory exists
    if not os.path.exists(extracted_dir):
        print(f"❌ Error: '{extracted_dir}' folder not found!")
        print(f"   Please run Step 2 first to extract images.")
        return False
    
    # Create output directories
    categories = {
        'model_town': ['model', 'town', 'road', 'roundabout', 'parking', 'lane', '13', '14', '15', '16', '17', '18', '20', '24'],
        'human_factors': ['human', 'factor', 'alcohol', 'seat', 'belt', 'safety', '25', '26', '27', '28', '29', '30', '31', '32', '33', '34', '35', '36'],
        'vehicle_controls': ['vehicle', 'control', 'steering', 'dashboard', 'gear', 'brake', '37', '38', '39', '40', '42', '43', '44', '45', '46', '47', '48', '49', '50', '51', '52', '53', '54', '55', '56', '57', '58', '59', '60', '61', '62', '63', '64', '65'],
        'observation': ['observation', 'mirror', 'blind', 'spot', '66'],
        'emergency': ['emergency', 'first', 'aid', 'reflector', 'extinguisher', '28', '29', '30', '31', '32', '33', '34', '35', '36'],
        'traffic_signs': ['sign', 'traffic', 'signal', '121', '126', '129', '130', '133', '134', '135', '136', '137', '141', '142', '143', '144', '150', '151', '152', '155', '157', '158', '159', '160', '161', '162', '163', '164', '165', '166', '172', '173', '174', '180', '181', '184', '187', '188', '193', '194', '195', '196', '197', '202', '203', '204', '205', '206', '209', '210', '211', '212', '213'],
        'hand_signals': ['hand', 'signal', 'gesture', '74', '75', '76', '77', '78', '79', '80', '84', '85', '86', '89', '92', '93', '94'],
        'skid_recovery': ['skid', 'recovery', '110', '111']
    }
    
    # Create category folders
    Path(output_dir).mkdir(parents=True, exist_ok=True)
    for category in categories.keys():
        Path(os.path.join(output_dir, category)).mkdir(parents=True, exist_ok=True)
    
    # Load manifest if exists
    manifest_path = os.path.join(extracted_dir, 'image_manifest.json')
    if os.path.exists(manifest_path):
        with open(manifest_path, 'r') as f:
            manifest = json.load(f)
        images = manifest.get('images', [])
    else:
        # Get all image files from extracted directory
        images = []
        for file in os.listdir(extracted_dir):
            if file.lower().endswith(('.png', '.jpeg', '.jpg', '.gif')):
                images.append({
                    'saved_filename': file,
                    'original_filename': file
                })
    
    # Organize each image
    organized_count = 0
    image_mapping = {}
    
    print("=" * 50)
    print("📁 ORGANIZING IMAGES")
    print("=" * 50)
    print()
    
    for img in images:
        filename = img.get('saved_filename', img.get('original_filename', ''))
        src_path = os.path.join(extracted_dir, filename)
        
        if not os.path.exists(src_path):
            continue
        
        # Determine category based on filename
        assigned_category = 'other'
        filename_lower = filename.lower()
        
        for category, keywords in categories.items():
            if any(keyword in filename_lower for keyword in keywords):
                assigned_category = category
                break
        
        # Copy to category folder
        dest_path = os.path.join(output_dir, assigned_category, filename)
        shutil.copy2(src_path, dest_path)
        
        # Store mapping
        image_mapping[filename] = {
            'category': assigned_category,
            'path': f'{output_dir}/{assigned_category}/{filename}',
            'relative_path': f'./{output_dir}/{assigned_category}/{filename}'
        }
        
        print(f"✅ {filename} → {assigned_category}/")
        organized_count += 1
    
    # Save mapping file
    mapping_path = os.path.join(output_dir, 'image_mapping.json')
    with open(mapping_path, 'w', encoding='utf-8') as f:
        json.dump({
            'created_date': datetime.now().isoformat(),
            'total_organized': organized_count,
            'mapping': image_mapping
        }, f, indent=2)
    
    print("-" * 50)
    print(f"\n✨ Successfully organized {organized_count} images!")
    print(f"📋 Mapping saved: {mapping_path}")
    print(f"📁 Images location: {output_dir}/")
    
    return True

def main():
    print("=" * 50)
    print("📸 IMAGE ORGANIZATION TOOL")
    print("=" * 50)
    print()
    
    success = organize_images()
    
    if success:
        print("\n" + "=" * 50)
        print("✅ STEP 3 COMPLETE!")
        print("=" * 50)
        print("\n📁 Your images are now organized in 'assets/images/' folder:")
        print("   • assets/images/model_town/")
        print("   • assets/images/human_factors/")
        print("   • assets/images/vehicle_controls/")
        print("   • assets/images/traffic_signs/")
        print("   • assets/images/observation/")
        print("   • ...and more categories")
        print("\n➡️ Next: Run Step 4 to generate HTML document")
    else:
        print("\n❌ Organization failed. Make sure Step 2 was completed first.")

if __name__ == "__main__":
    main()