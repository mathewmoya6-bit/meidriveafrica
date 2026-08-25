import os 
from supabase import create_client 
 
SUPABASE_URL = 'https://qpqkmmkrzxlhcpccefjn.supabase.co' 
SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFwcWttbWtyenhsaGNwY2NlZmpuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTUyNTQ3MiwiZXhwIjoyMDk1MTAxNDcyfQ.c1qNuU4vED70D6sydnn5BA7rSTS8DQZx5RjyHa8vVqs' 
supabase = create_client(SUPABASE_URL, SUPABASE_KEY) 
 
def upload_psv(): 
    units = [ 
        (1, 'INTRODUCTION TO PSV TRANSPORT', 'PSV Public Service Vehicle transport includes matatus, buses, taxis, coaches, and shuttles. Professional driving reduces accidents.') 
    ] 
    for u in units: 
        try: 
            supabase.table('psv_units').insert({'unit_number': u[0], 'title': u[1], 'content': u[2]}).execute() 
            print(f'Inserted unit {u[0]}') 
        except Exception as e: 
            print(f'Error: {e}') 
 
upload_psv() 
