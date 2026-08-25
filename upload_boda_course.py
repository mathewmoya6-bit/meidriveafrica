import os
from supabase import create_client

# Supabase configuration
SUPABASE_URL = 'https://qpqkmmkrzxlhcpccefjn.supabase.co'
SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFwcWttbWtyenhsaGNwY2NlZmpuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTUyNTQ3MiwiZXhwIjoyMDk1MTAxNDcyfQ.c1qNuU4vED70D6sydnn5BA7rSTS8DQZx5RjyHa8vVqs'

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

# Boda Boda Course Content (25 modules)
boda_units = [
    (1, 'INTRODUCTION TO BODA BODA TRANSPORT',
     """Understanding Boda Boda Transport

Boda boda transport is one of the largest transport sectors in Kenya.

It provides:
- Passenger transport
- Parcel delivery
- Employment opportunities
- Emergency transport services
- Business opportunities for youth

Importance of Professional Riding

Professional riding:
- Reduces accidents
- Protects passengers
- Improves income
- Builds customer trust
- Enhances public image"""),

    (2, 'MOTORCYCLE PARTS AND CONTROLS',
     """Main Motorcycle Parts

Important motorcycle parts include:
- Engine, Fuel tank, Brakes (front and rear)
- Clutch, Accelerator, Gear lever
- Tires, Chain, Battery
- Mirrors, Headlights, Indicators

Motorcycle Controls

Left Hand Controls:
- Clutch lever, Horn, Indicators, Headlight switch

Right Hand Controls:
- Front brake, Accelerator, Engine switch

Foot Controls:
- Rear brake, Gear lever"""),

    (3, 'RIDER SAFETY EQUIPMENT',
     """Personal Protective Equipment (PPE)

Every rider must wear:
- Approved helmet
- Reflective jacket
- Gloves
- Boots
- Protective clothing

Importance of Helmets

Helmets:
- Protect the head
- Reduce brain injuries
- Save lives

Passengers should also wear helmets."""),
]

# Add more units (4-25) - Run SQL instead for complete data
print("⚠️ For complete 25 modules, please run the SQL script in Supabase SQL Editor")
print("   The SQL script contains all 25 modules with full content.")

# Quiz questions
boda_quiz = [
    ('What is the most important safety equipment for a boda rider?',
     'Gloves', 'Helmet', 'Jacket', 'Boots', 'B',
     'Helmet is the most important safety equipment as it protects the head and can save lives'),

    ('How many passengers should a boda boda carry legally in Kenya?',
     'One', 'Two', 'Three', 'Four', 'A',
     'Legally, a boda boda should only carry ONE passenger. Carrying more is illegal and dangerous.'),
]

def upload_boda_course():
    """Upload Boda Boda course to Supabase"""
    
    print(f"📚 Uploading boda boda units...")
    
    for unit_num, title, content in boda_units:
        try:
            existing = supabase.table('boda_units').select('id').eq('unit_number', unit_num).execute()
            
            unit_data = {
                'unit_number': unit_num,
                'title': title,
                'content': content
            }
            
            if existing.data:
                supabase.table('boda_units').update(unit_data).eq('unit_number', unit_num).execute()
                print(f"  ✅ Updated Unit {unit_num}: {title[:40]}...")
            else:
                supabase.table('boda_units').insert(unit_data).execute()
                print(f"  ✅ Inserted Unit {unit_num}: {title[:40]}...")
        except Exception as e:
            print(f"  ❌ Error with Unit {unit_num}: {e}")
    
    print(f"\n📝 Uploading {len(boda_quiz)} quiz questions...")
    
    for q in boda_quiz:
        try:
            question_data = {
                'question': q[0],
                'option_a': q[1],
                'option_b': q[2],
                'option_c': q[3],
                'option_d': q[4],
                'correct_answer': q[5],
                'explanation': q[6]
            }
            supabase.table('boda_quiz').insert(question_data).execute()
            print(f"  ✅ Added: {q[0][:50]}...")
        except Exception as e:
            print(f"  ❌ Error: {e}")
    
    print("\n✅ Boda Boda course upload complete!")

# Run
if __name__ == "__main__":
    upload_boda_course()