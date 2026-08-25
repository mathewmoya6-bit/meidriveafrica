import re
import os
from docx import Document
from supabase import create_client, Client

SUPABASE_URL = 'https://qpqkmmkrzxlhcpccefjn.supabase.co'
SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFwcWttbWtyenhsaGNwY2NlZmpuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk1MjU0NzIsImV4cCI6MjA5NTEwMTQ3Mn0.Vw1hexN3NKoF_y9VFBFs_NUhJgFNNMwuyzDjImUcM6s'

supabase = create_client(SUPABASE_URL, SUPABASE_ANON_KEY)

def extract_docx_content(docx_path):
    doc = Document(docx_path)
    full_text = []
    for para in doc.paragraphs:
        if para.text.strip():
            full_text.append(para.text)
    return '\n'.join(full_text)

def extract_units(text):
    units = []
    unit_pattern = r'UNIT (\d+):\s*([^\n]+)\n(.*?)(?=\nUNIT \d+:|$)'
    matches = re.finditer(unit_pattern, text, re.DOTALL)
    for match in matches:
        unit_num = int(match.group(1))
        title = match.group(2).strip()
        content = match.group(3).strip()
        content = re.sub(r'!\[.*?\]\(.*?\)', '', content)
        content = re.sub(r'\n\s*\n', '\n\n', content)
        units.append({'unit_number': unit_num, 'title': title, 'content': content[:15000]})
    return units

def upload_units(units):
    print(f"Uploading {len(units)} units...")
    for unit in units:
        try:
            existing = supabase.table('units').select('id').eq('unit_number', unit['unit_number']).execute()
            if existing.data:
                supabase.table('units').update(unit).eq('unit_number', unit['unit_number']).execute()
                print(f"  Updated Unit {unit['unit_number']}")
            else:
                supabase.table('units').insert(unit).execute()
                print(f"  Inserted Unit {unit['unit_number']}")
        except Exception as e:
            print(f"  Error: {e}")

if __name__ == "__main__":
    DOCX_PATH = "LEARNER Hub.docx"
    if not os.path.exists(DOCX_PATH):
        print(f"File not found: {DOCX_PATH}")
        exit(1)
    print("Extracting content...")
    text = extract_docx_content(DOCX_PATH)
    units = extract_units(text)
    print(f"Found {len(units)} units")
    upload_units(units)
    print("Done!")