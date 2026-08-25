import os
from supabase import create_client

# Supabase configuration
SUPABASE_URL = 'https://qpqkmmkrzxlhcpccefjn.supabase.co'
SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFwcWttbWtyenhsaGNwY2NlZmpuIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTUyNTQ3MiwiZXhwIjoyMDk1MTAxNDcyfQ.c1qNuU4vED70D6sydnn5BA7rSTS8DQZx5RjyHa8vVqs'

supabase = create_client(SUPABASE_URL, SUPABASE_KEY)

# School Transport Course Content
school_transport_units = [
    (1, 'INTRODUCTION TO SCHOOL TRANSPORT',
     """Importance of School Transport Safety

School transport drivers carry children and therefore have a very high responsibility.

Safe school transport:
- Protects children
- Prevents accidents
- Builds trust with parents
- Supports learning
- Promotes discipline and safety

Responsibilities of a School Driver:

Drivers should:
- Drive safely
- Protect children
- Be punctual
- Respect traffic rules
- Communicate professionally
- Maintain discipline respectfully
- Report emergencies immediately"""),

    (2, 'CHILD SAFETY AND PROTECTION',
     """Child Protection Responsibilities

Drivers and attendants must:
- Treat children respectfully
- Avoid abusive language
- Avoid harassment or intimidation
- Never physically punish children
- Report child abuse concerns
- Protect children from dangerous situations

Child Safeguarding Rules

Drivers should NEVER:
- Use inappropriate language
- Touch children inappropriately
- Isolate children improperly
- Share harmful content with children
- Smoke or use drugs around children"""),

    (3, 'CHILD BEHAVIOR MANAGEMENT',
     """Understanding Child Behavior

Children may:
- Make noise
- Fight
- Bully others
- Refuse instructions
- Distract the driver
- Stand while vehicle moves

Drivers must remain calm, patient, and professional.

Safe Behavior Management

Drivers should:
- Use polite language
- Give clear instructions
- Encourage discipline respectfully
- Avoid shouting or insults
- Report serious misconduct to school administration

Dangerous Behaviors

Unsafe behavior includes:
- Opening doors while moving
- Leaning outside windows
- Throwing objects
- Fighting inside vehicle
- Distracting the driver"""),

    (4, 'SAFE LOADING AND BOARDING PROCEDURES',
     """Safe Loading Procedures

Before boarding:
- Park safely
- Use hazard lights where necessary
- Ensure vehicle is fully stopped
- Watch children carefully

During Boarding

Drivers and attendants should:
1. Allow orderly boarding
2. Prevent pushing and running
3. Help younger children
4. Ensure bags are safely placed
5. Confirm all children are seated
6. Ensure seat belts are used where available

Before Moving Vehicle

Drivers must:
- Check mirrors carefully
- Confirm doors are closed
- Ensure no child is near wheels
- Move slowly and carefully"""),

    (5, 'SAFE DROPPING PROCEDURES',
     """Safe Dropping Rules

Drivers should:
- Stop only at safe locations
- Avoid dangerous junctions
- Ensure children exit carefully
- Watch children crossing roads
- Wait until children move away safely

Young Children Safety

For younger children:
- Confirm responsible adults receive them
- Never leave children unattended
- Assist children crossing roads safely

Preventing Dropping Accidents

Drivers should:
- Avoid reversing near children
- Check blind spots carefully
- Keep children away from moving vehicles
- Use attendants where possible"""),

    (6, 'SCHOOL VEHICLE INSPECTION',
     """Daily Vehicle Inspection

Check:
- Tires
- Brakes
- Lights
- Mirrors
- Horn
- Seat belts
- Fire extinguisher
- First aid kit
- Emergency exits

Vehicle Cleanliness

School vehicles should:
- Be cleaned daily
- Have good ventilation
- Be free from dangerous objects
- Be comfortable for children"""),

    (7, 'ROAD SAFETY AND DEFENSIVE DRIVING',
     """Defensive Driving Techniques

Drivers should:
- Maintain safe distance
- Avoid overspeeding
- Anticipate danger
- Avoid distractions
- Watch for pedestrians

Special School Zone Safety

Drivers should:
- Slow near schools
- Watch for crossing children
- Observe traffic signs carefully
- Use extra caution during rain or darkness"""),

    (8, 'DRUG ABUSE, ALCOHOL, AND SMOKING',
     """Understanding Drug Abuse

Drug abuse affects safe driving and child safety.

Examples include:
- Alcohol
- Marijuana
- Cocaine
- Tobacco products
- Prescription drugs causing drowsiness

Effects of Drugs and Alcohol

Drugs and alcohol:
- Reduce concentration
- Slow reaction time
- Cause poor judgment
- Increase accidents
- Endanger children

Smoking Around Children

Drivers must NEVER:
- Smoke inside school vehicles
- Smoke around children
- Allow smoking inside vehicles

Professional Responsibilities

Drivers should:
- Never drive under influence
- Encourage sober driving
- Report unsafe colleagues
- Seek help for substance abuse problems"""),

    (9, 'CUSTOMER CARE AND COMMUNICATION',
     """Customer Care

Drivers should:
- Speak respectfully
- Communicate politely with parents
- Report delays professionally
- Cooperate with school administration

Parent Relations

Drivers should:
- Respect parents
- Keep time
- Inform parents during emergencies
- Maintain professionalism at all times"""),

    (10, 'PERSONAL HYGIENE AND SMART APPEARANCE',
     """Importance of Hygiene

Good hygiene:
- Prevents diseases
- Improves customer confidence
- Promotes professionalism

Hygiene Practices

Drivers should:
- Bathe daily
- Wear clean uniforms
- Wash hands regularly
- Avoid bad body odor
- Maintain clean vehicles"""),

    (11, 'DO NOT BE A CONDUIT OF CRIME',
     """Crime Prevention

Drivers should:
- Report suspicious activities
- Protect children from danger
- Avoid illegal activities
- Cooperate with police and schools

Suspicious Situations

Be alert if:
- Unknown persons attempt child pickup
- Suspicious packages are found
- Dangerous individuals approach children"""),

    (12, 'EMERGENCY HANDLING',
     """Accident Procedures

1. Stop safely
2. Protect children
3. Call emergency services
4. Inform school management
5. Contact parents where necessary

Fire Emergencies

Drivers should:
- Evacuate children calmly
- Use emergency exits
- Use fire extinguisher if trained
- Keep children away from danger"""),

    (13, 'FIRST AID AWARENESS',
     """Basic First Aid Knowledge

Drivers should know:
- Emergency contacts
- Bleeding control basics
- Safe evacuation
- How to seek medical assistance quickly"""),

    (14, 'NTSA SCHOOL TRANSPORT REGULATIONS',
     """Legal Requirements

School vehicles should have:
- Valid insurance
- Inspection certificate
- First aid kit
- Fire extinguisher
- Seat belts
- Speed governor where applicable

Driver Requirements

Drivers must:
- Hold valid driving license
- Be medically fit
- Observe traffic laws
- Maintain discipline and professionalism""")
]

# Quiz questions
school_transport_quiz = [
    ('What should a driver confirm before moving the vehicle?',
     'Music volume', 'Children are seated safely', 'Phone battery', 'Fuel receipt', 'B',
     'Always confirm all children are seated safely before moving the vehicle'),
    
    ('Why should drivers avoid drugs and alcohol?',
     'To save money', 'To avoid traffic police only', 'They reduce concentration and increase accidents', 'To impress parents', 'C',
     'Drugs and alcohol reduce concentration, slow reaction time, and increase accident risk'),
    
    ('What should a driver do if a child is being bullied inside the vehicle?',
     'Ignore it', 'Join the bullying', 'Report to school administration', 'Shout at children', 'C',
     'Report serious misconduct to school administration professionally'),
    
    ('What is the first thing a driver should do in an accident?',
     'Call parents first', 'Stop safely and protect children', 'Drive away', 'Blame others', 'B',
     'Stop safely and protect children first, then call emergency services'),
    
    ('What equipment must school vehicles have?',
     'Radio only', 'GPS only', 'First aid kit and fire extinguisher', 'TV screens', 'C',
     'School vehicles must have first aid kit and fire extinguisher as per NTSA regulations'),
    
    ('When should drivers smoke?',
     'Inside vehicle', 'Near children', 'Never around children or inside vehicle', 'During breaks', 'C',
     'Drivers must NEVER smoke inside school vehicles or around children'),
    
    ('What should drivers check daily?',
     'Tires, brakes, lights, mirrors', 'Only fuel', 'Only radio', 'Only GPS', 'A',
     'Daily inspection should include tires, brakes, lights, mirrors, horn, seat belts, and emergency equipment'),
    
    ('How should drivers handle misbehaving children?',
     'Use polite language and give clear instructions', 'Shout at them', 'Beat them', 'Ignore them', 'A',
     'Use polite language, give clear instructions, and encourage discipline respectfully')
]

def upload_school_transport():
    """Upload School Transport course to Supabase"""
    
    print(f"📚 Uploading {len(school_transport_units)} school transport units...")
    
    for unit_num, title, content in school_transport_units:
        try:
            existing = supabase.table('school_transport_units').select('id').eq('unit_number', unit_num).execute()
            
            unit_data = {
                'unit_number': unit_num,
                'title': title,
                'content': content
            }
            
            if existing.data:
                supabase.table('school_transport_units').update(unit_data).eq('unit_number', unit_num).execute()
                print(f"  ✅ Updated Unit {unit_num}: {title[:40]}...")
            else:
                supabase.table('school_transport_units').insert(unit_data).execute()
                print(f"  ✅ Inserted Unit {unit_num}: {title[:40]}...")
        except Exception as e:
            print(f"  ❌ Error with Unit {unit_num}: {e}")
    
    print(f"\n📝 Uploading {len(school_transport_quiz)} quiz questions...")
    
    for q in school_transport_quiz:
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
            supabase.table('school_transport_quiz').insert(question_data).execute()
            print(f"  ✅ Added: {q[0][:50]}...")
        except Exception as e:
            print(f"  ❌ Error: {e}")
    
    print("\n✅ School Transport course upload complete!")

# Run
if __name__ == "__main__":
    upload_school_transport()