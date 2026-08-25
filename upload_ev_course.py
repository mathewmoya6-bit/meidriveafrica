import os
from supabase import create_client

# Supabase configuration
SUPABASE_URL = 'https://qpqkmmkrzxlhcpccefjn.supabase.co'
SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFwcWttbWtyenhsaGNwY2NlZmpuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTUyNTQ3MiwiZXhwIjoyMDk1MTAxNDcyfQ.c1qNuU4vED70D6sydnn5BA7rSTS8DQZx5RjyHa8vVqs'

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

# EV Course content
ev_units = [
    (1, 'INTRODUCTION TO EVs & ELECTRIC MOTORBIKES',
     '''INTRODUCTION TO EV TECHNOLOGY

Electric Vehicle (EV) Types:
- Battery Electric Vehicle (BEV): Fully electric, no gasoline engine
- Plug-in Hybrid Electric Vehicle (PHEV): Both electric motor and gasoline engine
- Hybrid Electric Vehicle (HEV): Electric motor assists gasoline engine

Electric Motorcycle Types:
- Electric boda bodas
- Electric scooters
- Electric delivery bikes
- Electric three-wheelers

MAJOR PARTS OF AN ELECTRIC MOTORBIKE:

Key Components:
1. Battery Pack: Stores electrical power
2. Hub Motor / Mid-Drive Motor: Drives the motorcycle wheels
3. Controller: Controls motor speed and acceleration
4. Charger: Recharges the battery safely
5. Dashboard: Displays battery level, speed, warnings

Benefits of Electric Motorcycles:
- Zero tailpipe emissions
- Lower operating costs
- Quieter operation
- Instant torque
- Less vibration
- Lower maintenance costs'''),

    (2, 'ELECTRIC MOTORBIKE COMPONENTS',
     '''MAIN COMPONENTS DETAILED:

Battery Pack:
- Stores electrical power
- Lithium-ion technology
- Located in the floorboard or under seat
- Must be handled with care

Hub Motor / Mid-Drive Motor:
- Drives the motorcycle wheels
- Hub motor: Built into wheel
- Mid-drive motor: Mounted near pedals/center
- Provides instant torque

Controller:
- Controls motor speed and acceleration
- Regulates power from battery to motor
- Manages regenerative braking
- Monitors system health

Charger:
- Recharges the battery safely
- Converts AC to DC power
- Has safety protections
- Various charging speeds available

Dashboard Displays:
- Battery level indicator
- Current speed
- Warning lights
- Range estimate
- Error codes
- Turn signals
- Headlight indicator

Learning Outcomes:
- Identify all major components
- Understand component functions
- Perform basic electric motorcycle inspection'''),

    (3, 'ELECTRIC MOTORBIKE SAFETY',
     '''COMMON RISKS:

- Electric shock
- Battery overheating
- Wet-weather hazards
- Silent operation accidents
- Charging fire

RIDER SAFETY RULES:

ALWAYS:
- Wear helmet
- Wear reflective jacket
- Inspect brakes
- Check battery level
- Use headlights
- Follow traffic rules

NEVER:
- Overload bike
- Charge with damaged cable
- Expose battery to water
- Tamper with wiring
- Ride without proper gear
- Ignore warning lights

PPE (Protective Equipment):

Mandatory:
- Helmet (certified)
- Gloves
- Reflective vest/jacket
- Boots (closed toe)

Recommended:
- Knee guards
- Elbow guards
- Riding pants
- Eye protection'''),

    (4, 'EV BATTERY HANDLING & SWAPPING',
     '''LITHIUM-ION BATTERY BASICS:

- High energy density
- Long lifespan
- Requires proper handling
- Sensitive to extreme temperatures

BATTERY MANAGEMENT:
- Charging cycles affect lifespan
- Avoid complete discharge
- Store at 50-80% charge
- Keep in cool, dry place

BATTERY SWAPPING SAFETY:

Before Swapping:
- Turn off motorcycle
- Wear gloves
- Check battery condition
- Ensure dry environment

During Swapping:
- Avoid dropping battery
- Secure connectors properly
- Don't force connections
- Check for damage

After Swapping:
- Confirm lock mechanism
- Check dashboard indicators
- Verify battery level
- Test throttle response

BATTERY DAMAGE SIGNS:
- Swelling or bulging
- Smoke or burning smell
- Leakage
- Overheating
- Unusual sounds
- Reduced performance'''),

    (5, 'CHARGING PROTOCOLS FOR EVs & E-BIKES',
     '''CHARGING TYPES:

1. Home Charging:
   - Standard wall outlet (Level 1)
   - Dedicated home charger (Level 2)
   - Overnight charging

2. Commercial Charging Stations:
   - Public charging networks
   - Faster charging speeds
   - Payment required usually

3. Battery Swapping Stations:
   - Quick exchange
   - Pay-per-swap or subscription

SAFE CHARGING STEPS:

Before Charging:
- Inspect charger and cable
- Ensure dry environment
- Verify proper socket/outlet

During Charging:
- Monitor charging progress
- Watch for overheating
- Keep area ventilated

After Charging:
- Disconnect safely
- Store charger properly
- Close charging port cover

CHARGING STATION RULES:
- No smoking
- No open flames
- Avoid water exposure
- Don't block other chargers'''),

    (6, 'SAFE RIDING TECHNIQUES FOR ELECTRIC MOTORBIKES',
     '''DEFENSIVE RIDING:

- Always anticipate hazards
- Maintain safe following distance
- Scan ahead 12-15 seconds
- Have escape routes planned

BRAKING TECHNIQUES:
- Use both brakes together
- Apply progressive pressure
- Don't grab brakes suddenly
- Use regenerative braking when possible

BATTERY CONSERVATION RIDING:
- Smooth acceleration
- Maintain steady speed
- Anticipate stops
- Use eco mode if available

NIGHT RIDING:
- Use headlights
- Wear reflective gear
- Reduce speed
- Increase following distance

WET WEATHER RIDING:
- Reduce speed significantly
- Increase following distance
- Avoid painted lines
- Use gentle inputs

IMPORTANT SKILLS:
- Smooth acceleration control
- Energy-efficient riding
- Hazard awareness (potholes, pedestrians, vehicles, slippery roads)'''),

    (7, 'EV MAINTENANCE & INSPECTION',
     '''DAILY INSPECTION CHECKLIST:

Check:
- Battery level
- Tire pressure and condition
- Brakes (front and rear)
- Lights (headlight, brake light, turn signals)
- Horn functionality
- Suspension
- Mirrors
- Throttle response

WEEKLY INSPECTION:
- Charging cables
- Electrical connectors
- Battery condition
- Fasteners and bolts
- Brake pads wear

CLEANING PROCEDURES:

DO:
- Use dry cloth for electronics
- Keep battery compartment clean
- Wipe down after rides
- Clean lights regularly

DO NOT:
- Pressure wash electronics
- Expose charging ports to water
- Use harsh chemicals
- Spray water directly at battery

WARNING SIGNS:
- Reduced range
- Longer charging time
- Unusual noises
- Warning lights on dashboard'''),

    (8, 'EMERGENCY RESPONSE & FIRE SAFETY',
     '''EV ACCIDENT RESPONSE:

IMMEDIATE ACTIONS:
1. Stop safely
2. Turn off power
3. Move away from vehicle
4. Call emergency services
5. Isolate area

ELECTRIC SHOCK RISKS:
- Don't touch exposed wires
- Orange cables = high voltage
- Wait for trained responders

FIRE SAFETY:

Appropriate Extinguishers:
- ABC extinguisher
- Lithium-ion compatible extinguisher
- Class D for metal fires
- DO NOT use water on battery fires

If Battery Fire Occurs:
- Evacuate area immediately
- Call fire department
- Maintain safe distance (30+ feet)
- Battery fires can reignite

EMERGENCY KIT CONTENTS:
- First aid supplies
- Fire extinguisher
- Emergency contact numbers
- Reflective triangles
- Flashlight'''),

    (9, 'CUSTOMER SERVICE & PROFESSIONAL RIDING',
     '''PROFESSIONAL RIDER CONDUCT:

Key Areas:
- Respect for customers, pedestrians, and other road users
- Obeying traffic laws and company policies
- Maintaining honesty and integrity
- Avoiding rude language or misconduct
- Wearing proper riding gear and identification

CUSTOMER HANDLING SKILLS:
- Polite greetings
- Listening carefully
- Clear communication
- Patience and respect
- Problem-solving attitude

BEST PRACTICES:
- Confirm customer name and destination
- Handle customer property carefully
- Inform customers about delays
- Thank customers after service

DELIVERY SAFETY:
- Inspect motorcycle before trips
- Secure packages properly
- Use helmets and reflective jackets
- Avoid speeding
- Maintain safe following distance

PROFESSIONAL RIDER EXPECTATIONS:
- Responsibility
- Discipline
- Honesty
- Reliability
- Respectfulness
- Safety consciousness

ROAD DISCIPLINE:
- Obey traffic signs
- Use indicators properly
- Respect pedestrian crossings
- Avoid dangerous overtaking
- Maintain lane discipline

VEHICLE CLEANLINESS:
- Keep mirrors, headlights, seat clean
- Maintain number plate visibility
- Clean delivery boxes
- Check tires regularly

PROFESSIONALISM OUTCOMES:
- Career growth
- Customer loyalty
- Higher ratings
- Increased earnings
- Strong company reputation''')
]

def upload_ev_course():
    """Upload EV course units to Supabase"""
    
    # Create table if not exists
    try:
        supabase.table('ev_units').select('id').limit(1).execute()
        print("✅ ev_units table exists")
    except:
        print("⚠️ Run SQL to create ev_units table first")
        return
    
    print(f"📚 Uploading {len(ev_units)} EV course units...")
    
    for unit_num, title, content in ev_units:
        try:
            # Check if unit exists
            existing = supabase.table('ev_units').select('id').eq('unit_number', unit_num).execute()
            
            unit_data = {
                'unit_number': unit_num,
                'title': title,
                'content': content
            }
            
            if existing.data:
                supabase.table('ev_units').update(unit_data).eq('unit_number', unit_num).execute()
                print(f"  ✅ Updated Unit {unit_num}: {title[:40]}...")
            else:
                supabase.table('ev_units').insert(unit_data).execute()
                print(f"  ✅ Inserted Unit {unit_num}: {title[:40]}...")
        except Exception as e:
            print(f"  ❌ Error with Unit {unit_num}: {e}")
    
    print("\n✅ EV course upload complete!")

# Run the upload
if __name__ == "__main__":
    upload_ev_course()