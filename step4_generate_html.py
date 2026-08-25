#!/usr/bin/env python3
"""
Step 4: Generate HTML document with embedded images
Usage: python step4_generate_html.py
"""

import json
import os
from pathlib import Path
from datetime import datetime

def load_json_data(json_path='learner_hub_complete.json'):
    """Load the JSON data"""
    if not os.path.exists(json_path):
        print(f"❌ Error: '{json_path}' not found!")
        print(f"   Please make sure the JSON file is in the current directory")
        return None
    
    with open(json_path, 'r', encoding='utf-8') as f:
        return json.load(f)

def load_image_mapping(mapping_path='assets/images/image_mapping.json'):
    """Load the image mapping from Step 3"""
    if os.path.exists(mapping_path):
        with open(mapping_path, 'r', encoding='utf-8') as f:
            return json.load(f)
    return None

def generate_html(data, image_mapping, output_path='output/learner_hub.html'):
    """Generate HTML document with images"""
    
    # Create output directory
    Path(os.path.dirname(output_path)).mkdir(parents=True, exist_ok=True)
    
    # Helper function to find image
    def find_image_path(reference):
        if image_mapping and 'mapping' in image_mapping:
            for filename, info in image_mapping['mapping'].items():
                if reference in filename or filename in reference:
                    return info.get('relative_path', '')
        return None
    
    # Start building HTML
    html = f"""<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{data.get('document_title', 'Driver Training Manual')}</title>
    <style>
        * {{
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }}
        
        body {{
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #f5f5f5;
        }}
        
        .container {{
            max-width: 1200px;
            margin: 0 auto;
            background-color: white;
            box-shadow: 0 0 20px rgba(0,0,0,0.1);
        }}
        
        .header {{
            background: linear-gradient(135deg, #1e3c72 0%, #2a5298 100%);
            color: white;
            padding: 40px;
            text-align: center;
        }}
        
        .header h1 {{
            font-size: 2.5em;
            margin-bottom: 10px;
        }}
        
        .header .version {{
            opacity: 0.9;
            font-size: 0.9em;
        }}
        
        .toc {{
            background-color: #f8f9fa;
            padding: 30px;
            border-bottom: 1px solid #dee2e6;
        }}
        
        .toc h2 {{
            color: #1e3c72;
            margin-bottom: 20px;
            border-left: 4px solid #2a5298;
            padding-left: 15px;
        }}
        
        .toc ul {{
            columns: 2;
            list-style: none;
        }}
        
        .toc li {{
            margin-bottom: 8px;
        }}
        
        .toc a {{
            text-decoration: none;
            color: #2a5298;
            transition: color 0.3s;
        }}
        
        .toc a:hover {{
            color: #1e3c72;
            text-decoration: underline;
        }}
        
        .unit {{
            padding: 40px;
            border-bottom: 2px solid #e9ecef;
        }}
        
        .unit:last-child {{
            border-bottom: none;
        }}
        
        .unit-title {{
            color: #1e3c72;
            font-size: 1.8em;
            margin-bottom: 20px;
            border-left: 5px solid #2a5298;
            padding-left: 20px;
        }}
        
        .subtitle {{
            font-size: 1.3em;
            color: #2a5298;
            margin: 20px 0 15px 0;
            padding-left: 15px;
            border-left: 3px solid #2a5298;
        }}
        
        .subsection {{
            margin: 20px 0 20px 20px;
        }}
        
        .subsection h3 {{
            color: #495057;
            margin: 15px 0 10px 0;
        }}
        
        .content-text {{
            margin: 15px 0;
            text-align: justify;
        }}
        
        .feature-list, .rule-list {{
            margin: 15px 0 15px 40px;
        }}
        
        .feature-list li, .rule-list li {{
            margin: 8px 0;
        }}
        
        .image-container {{
            margin: 30px 0;
            text-align: center;
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
        }}
        
        .image-container img {{
            max-width: 100%;
            height: auto;
            border-radius: 5px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
        }}
        
        .caption {{
            margin-top: 10px;
            font-size: 0.9em;
            color: #6c757d;
            font-style: italic;
        }}
        
        .table-container {{
            overflow-x: auto;
            margin: 20px 0;
        }}
        
        table {{
            width: 100%;
            border-collapse: collapse;
            background-color: white;
        }}
        
        th, td {{
            border: 1px solid #dee2e6;
            padding: 12px;
            text-align: left;
        }}
        
        th {{
            background-color: #e9ecef;
            font-weight: 600;
        }}
        
        tr:nth-child(even) {{
            background-color: #f8f9fa;
        }}
        
        .note {{
            background-color: #fff3cd;
            border-left: 4px solid #ffc107;
            padding: 15px;
            margin: 20px 0;
            border-radius: 4px;
        }}
        
        .warning {{
            background-color: #f8d7da;
            border-left: 4px solid #dc3545;
            padding: 15px;
            margin: 20px 0;
            border-radius: 4px;
            color: #721c24;
        }}
        
        .footer {{
            background-color: #f8f9fa;
            text-align: center;
            padding: 20px;
            font-size: 0.85em;
            color: #6c757d;
            border-top: 1px solid #dee2e6;
        }}
        
        @media (max-width: 768px) {{
            .container {{
                margin: 0;
            }}
            
            .unit {{
                padding: 20px;
            }}
            
            .toc ul {{
                columns: 1;
            }}
            
            .unit-title {{
                font-size: 1.5em;
            }}
        }}
        
        @media print {{
            body {{
                background-color: white;
            }}
            
            .container {{
                box-shadow: none;
            }}
            
            .toc {{
                break-after: page;
            }}
            
            .unit {{
                break-inside: avoid;
            }}
        }}
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>{data.get('document_title', 'Driver Training Manual')}</h1>
            <div class="version">Version {data.get('version', '1.0')} | Generated {datetime.now().strftime('%Y-%m-%d')}</div>
        </div>
"""
    
    # Add Table of Contents
    if 'table_of_contents' in data:
        html += """
        <div class="toc">
            <h2>📖 Table of Contents</h2>
            <ul>
"""
        for item in data['table_of_contents']:
            # Create anchor link
            anchor = item.lower().replace(' ', '-').replace(':', '').replace('--', '-')
            html += f'                <li><a href="#{anchor}">{item}</a></li>\n'
        html += """
            </ul>
        </div>
"""
    
    # Process each unit
    for unit in data.get('units', []):
        unit_id = unit.get('unit_id', '')
        title = unit.get('title', '')
        
        # Create anchor
        anchor = f"{title.lower().replace(' ', '-').replace(':', '').replace('--', '-')}"
        if unit_id:
            anchor = f"unit-{unit_id}"
        
        html += f"""
        <div class="unit" id="{anchor}">
            <h2 class="unit-title">{f'Unit {unit_id}: ' if unit_id else ''}{title}</h2>
            <div class="content-text">{unit.get('content', '')}</div>
"""
        
        # Add unit-level images
        for img in unit.get('images', []):
            img_path = find_image_path(img.get('reference', ''))
            if img_path and os.path.exists(img_path[2:]):  # Remove ./ prefix
                html += f"""
            <div class="image-container">
                <img src="{img_path}" alt="{img.get('alt_text', 'Image')}" loading="lazy">
                <div class="caption">{img.get('caption', '')}</div>
            </div>
"""
        
        # Process subsections
        for subsection in unit.get('subsections', []):
            heading = subsection.get('heading', '')
            html += f"""
            <div class="subsection">
                <h3>{heading}</h3>
"""
            
            # Handle different content types
            content = subsection.get('content')
            if isinstance(content, list):
                html += '<ul class="feature-list">\n'
                for item in content:
                    html += f'                    <li>{item}</li>\n'
                html += '                </ul>\n'
            elif isinstance(content, str):
                html += f'                <div class="content-text">{content}</div>\n'
            
            # Handle special structures
            if 'rules' in subsection:
                html += '<ul class="rule-list">\n'
                for rule in subsection['rules']:
                    html += f'                    <li>{rule}</li>\n'
                html += '                </ul>\n'
            
            if 'parts' in subsection:
                html += '<ul class="feature-list">\n'
                for part in subsection['parts']:
                    html += f'                    <li>{part}</li>\n'
                html += '                </ul>\n'
            
            if 'types' in subsection:
                for parking_type in subsection['types']:
                    html += f'                <h4>{parking_type["name"]}</h4>\n'
                    html += '<ul class="rule-list">\n'
                    for rule in parking_type.get('rules', []):
                        html += f'                    <li>{rule}</li>\n'
                    html += '                </ul>\n'
            
            if 'lanes' in subsection:
                for lane, options in subsection['lanes'].items():
                    html += f'                <h4>{lane}</h4>\n'
                    html += '<ul class="feature-list">\n'
                    for option in options:
                        html += f'                    <li>{option}</li>\n'
                    html += '                </ul>\n'
            
            if 'table' in subsection:
                html += '<div class="table-container">\n'
                html += '    <table>\n'
                if subsection['table']:
                    # Get headers from first row
                    headers = subsection['table'][0].keys()
                    html += '        <thead>\n            <tr>'
                    for header in headers:
                        html += f'<th>{header}</th>'
                    html += '</tr>\n        </thead>\n        <tbody>\n'
                    for row in subsection['table']:
                        html += '            <tr>'
                        for header in headers:
                            html += f'<td>{row.get(header, "")}</td>'
                        html += '</tr>\n'
                    html += '        </tbody>\n'
                html += '    </table>\n</div>\n'
            
            if 'items' in subsection:
                html += '<div class="table-container">\n'
                html += '    <table>\n        <thead>\n            <tr><th>Equipment</th><th>Function</th></tr>\n        </thead>\n        <tbody>\n'
                for item in subsection['items']:
                    html += f'            <tr><td>{item.get("Equipment", "")}</td><td>{item.get("Function", "")}</td></tr>\n'
                html += '        </tbody>\n    </table>\n</div>\n'
            
            # Add subsection images
            for img in subsection.get('images', []):
                img_path = find_image_path(img.get('reference', ''))
                if img_path and os.path.exists(img_path[2:]):
                    html += f"""
            <div class="image-container">
                <img src="{img_path}" alt="{img.get('alt_text', 'Image')}" loading="lazy">
                <div class="caption">{img.get('caption', '')}</div>
            </div>
"""
            
            html += '            </div>\n'
        
        html += '        </div>\n'
    
    # Add footer
    html += f"""
        <div class="footer">
            <p>© {datetime.now().year} Driver Training Manual | All Rights Reserved</p>
            <p>Generated from LEARNER Hub training material</p>
        </div>
    </div>
</body>
</html>
"""
    
    # Write HTML file
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write(html)
    
    print(f"✅ HTML generated: {output_path}")
    return output_path

def main():
    print("=" * 50)
    print("📄 HTML DOCUMENT GENERATOR")
    print("=" * 50)
    print()
    
    # Load JSON data
    print("📖 Loading JSON data...")
    data = load_json_data('learner_hub_complete.json')
    if not data:
        return
    
    # Load image mapping
    print("🖼️ Loading image mapping...")
    image_mapping = load_image_mapping()
    if image_mapping:
        print(f"   Found {image_mapping.get('total_organized', 0)} organized images")
    else:
        print("   No image mapping found - images will not be displayed")
    
    # Generate HTML
    print("\n🔨 Generating HTML document...")
    output_path = generate_html(data, image_mapping)
    
    print("\n" + "=" * 50)
    print("✅ STEP 4 COMPLETE!")
    print("=" * 50)
    print(f"\n📄 Your document is ready: {output_path}")
    print("\n💡 Open the file in your web browser to view:")
    print(f"   • Double-click: {output_path}")
    print("   • Or run: start output/learner_hub.html (Windows)")
    print("   • Or run: open output/learner_hub.html (Mac)")

if __name__ == "__main__":
    main()